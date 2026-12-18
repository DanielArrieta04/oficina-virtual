import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import type { Prospect } from "@/generated/prisma/client";
import { mapsLink, priority, whatsappUrl } from "./contact";
import { rank, searchPlaces } from "./places";
import { parseOrder, type Search } from "./query";
import { roster, seal, type Agent } from "./roster";

const profilePath = (agent: Agent) => join(process.cwd(), "agents", agent + ".md");
export const readProfile = (agent: Agent) => readFile(profilePath(agent), "utf8");

export async function saveProfile(agent: Agent, profile: string) {
  const path = profilePath(agent);
  const temporary = path + "." + randomUUID();
  await writeFile(temporary, profile, "utf8");
  await rename(temporary, path);
}

async function runAgent(agent: Agent, input: string, fallback: string, chat = false) {
  const task = await db.activity.create({ data: { agent, input, output: "", status: chat ? "chat-running" : "running" } });
  try {
    const instructions = await readProfile(agent);
    let output = fallback;
    const key = process.env.OPENAI_API_KEY?.trim();
    if (key) {
      const history = chat ? await db.activity.findMany({
        where: { agent, status: "chat" }, orderBy: { createdAt: "desc" }, take: 6,
      }) : [];
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || "gpt-4.1-mini", store: false, max_output_tokens: 450,
          instructions: instructions + "\nResponde en español. Usa solo los datos entregados y señala verificaciones pendientes. No puedes aprobar, publicar ni enviar mensajes.",
          input: [...history.reverse().flatMap((entry) => [
            { role: "user", content: entry.input }, { role: "assistant", content: entry.output },
          ]), { role: "user", content: input }],
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error("OpenAI respondió con HTTP " + response.status + ".");
      const result = await response.json() as { output?: { content?: { type: string; text?: string }[] }[] };
      output = result.output?.flatMap((item) => item.content ?? []).filter((item) => item.type === "output_text").map((item) => item.text).join("\n").trim() || fallback;
    }
    await db.activity.update({ where: { id: task.id }, data: { output, status: chat ? "chat" : "done" } });
    return output;
  } catch (error) {
    await db.activity.update({ where: { id: task.id }, data: { output: "La ejecución se interrumpió.", status: chat ? "chat-error" : "error" } });
    throw error;
  }
}

export async function chatWith(agent: Agent, input: string) {
  const search = parseOrder(input);
  const guidance = {
    shepard: "Prepararía una misión para " + search.sector + " en " + search.zone + ". Pásala al lanzador para ejecutar los cuatro pasos.",
    arthur: "Para rastrear " + search.sector + " en " + search.zone + " revisaría ubicación, teléfono y enlace web en la ficha.",
    lara: "Para «" + input + "», empezaría con una portada editorial, servicios verificables y una acción de contacto.",
    kratos: "Pendiente de revisión. Para auditar «" + input + "» necesito la ficha de origen y la demo.",
  };
  return runAgent(agent, input, guidance[agent], true);
}

export async function prospectSearch(search: Search) {
  const input = search.sector + " en " + search.zone;
  const task = await db.activity.create({ data: { agent: "arthur", input, output: "", status: "running" } });
  try {
    await readProfile("arthur");
    const prospects = [...new Map((await searchPlaces(search)).map((lead) => [lead.slug, lead])).values()];
    const report = prospects.length
      ? "Rastreé " + input + ". Esto encontré: " + (["alta", "media", "baja"] as const)
        .map((level) => prospects.filter((entry) => priority(entry.website) === level).length + " de prioridad " + level).join(", ") + "."
      : "Revisé " + input + ". No encontré fichas que cumplan los filtros.";
    await db.$transaction([
      ...prospects.map((lead) => db.prospect.upsert({
        // Para Google, slug es el ID de Place, estable entre búsquedas.
        where: { slug: lead.slug }, update: {}, create: { ...lead, stage: "arthur" },
      })),
      db.activity.update({ where: { id: task.id }, data: { output: report, status: "prospected" } }),
    ]);
    return { prospects: prospects.map((lead) => ({ ...lead, priority: priority(lead.website) })), report };
  } catch (error) {
    const output = error instanceof Error ? error.message : "Falló la prospección.";
    await db.activity.update({ where: { id: task.id }, data: { output, status: "error" } });
    throw error;
  }
}

function audit(entry: Prospect) {
  const services = Array.isArray(entry.services) ? entry.services : [];
  if (!entry.name.trim() || !entry.address.trim() || services.length < 2 || services.some((item) => typeof item !== "string" || !item.trim())) {
    return "Inaceptable. Corrige esto: ficha o servicios incompletos.";
  }
  if (/lorem ipsum|soluciones innovadoras|lleva tu negocio al siguiente nivel|calidad que mereces/i.test([entry.name, ...services].join(" "))) {
    return "Inaceptable. Corrige esto: sustituye el texto genérico por información del negocio.";
  }
  if (entry.source === "google" && !mapsLink(entry.mapsUrl)) {
    return "Inaceptable. Corrige esto: la ficha de Google Maps requiere un enlace válido.";
  }
  if (entry.source === "google" && !whatsappUrl(entry.phone, entry.website, entry.name)) {
    return "Inaceptable. Corrige esto: confirma un WhatsApp del negocio. El teléfono de Google no permite construir el enlace.";
  }
  return seal;
}

async function designAndReview(slugs: string[]) {
  const pending = await db.prospect.findMany({ where: { slug: { in: slugs }, stage: { not: "ready" } } });
  if (pending.length) {
    const inProgress = { slug: { in: pending.map(({ slug }) => slug) }, stage: { not: "ready" } };
    await db.prospect.updateMany({ where: inProgress, data: { stage: "lara", verdict: null } });
    await runAgent("lara", JSON.stringify(pending.map(({ name, sector, services }) => ({ name, sector, services }))), "Preparé las propuestas con servicios del rubro, ubicación y contacto de cada ficha.");
    await db.prospect.updateMany({ where: inProgress, data: { stage: "kratos", verdict: "Revisión en curso." } });

    const audited = pending.map((entry) => ({ entry, verdict: audit(entry) }));
    const review = await runAgent(
      "kratos", "Revisa el contenido visible. Si detectas texto genérico, empieza con «Inaceptable. Corrige esto:». " +
        JSON.stringify(audited.map(({ entry, verdict }) => ({ name: entry.name, services: entry.services, verdict }))),
      audited.map(({ entry, verdict }) => entry.name + " · " + verdict).join("\n"),
    );
    const veto = process.env.OPENAI_API_KEY?.trim() && review.startsWith("Inaceptable. Corrige esto:") ? review : null;
    await db.$transaction(audited.map(({ entry, verdict }) => db.prospect.updateMany({
      where: { slug: entry.slug, stage: "kratos" },
      data: { verdict: verdict === seal ? veto ?? seal : verdict, stage: verdict === seal && !veto ? "ready" : "kratos" },
    })));
  }
  return db.prospect.count({ where: { slug: { in: slugs }, stage: "ready", verdict: seal } });
}

export async function designProspect(slug: string) {
  const prospect = await db.prospect.findUnique({ where: { slug }, select: { slug: true } });
  if (!prospect) return null;
  await designAndReview([slug]);
  const result = await db.prospect.findUniqueOrThrow({ where: { slug }, select: { verdict: true } });
  return result.verdict ?? "Propuesta preparada.";
}

export async function launch(input: string) {
  const search = parseOrder(input);
  if (!search.sector || search.sector.length > 120 || !search.zone || search.zone.length > 100) {
    throw new Error("Escribe un sector y una zona de Bogotá.");
  }
  await runAgent("shepard", input, "Orden registrada para " + search.sector + " en " + search.zone + ".");
  const { prospects, report } = await prospectSearch(search);
  if (!prospects.length) return report;
  const ready = await designAndReview(prospects.map(({ slug }) => slug));
  return ready + " de " + prospects.length + " prospectos pasaron a aprobación.";
}

export async function snapshot() {
  const [prospects, counts, active, fieldLog] = await Promise.all([
    db.prospect.findMany({ orderBy: { updatedAt: "desc" } }),
    db.activity.groupBy({ by: ["agent"], where: { status: { in: ["done", "chat", "prospected"] } }, _count: { _all: true } }),
    db.activity.findMany({ where: { status: { in: ["running", "chat-running"] }, createdAt: { gte: new Date(Date.now() - 90_000) } }, distinct: ["agent"], select: { agent: true } }),
    db.activity.findFirst({ where: { agent: "arthur", status: "prospected" }, orderBy: { createdAt: "desc" }, select: { output: true } }),
  ]);
  return {
    fieldLog: fieldLog?.output ?? null,
    prospects: prospects.sort((a, b) => rank(a.website) - rank(b.website)).map((entry) => ({ ...entry, priority: priority(entry.website), approvedAt: entry.approvedAt?.toISOString() ?? null, updatedAt: entry.updatedAt.toISOString() })),
    agents: Object.fromEntries(Object.keys(roster).map((agent) => [
      agent, { count: counts.find((entry) => entry.agent === agent)?._count._all ?? 0, busy: active.some((entry) => entry.agent === agent) },
    ])),
  };
}
