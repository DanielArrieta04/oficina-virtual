import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import { parseOrder, searchPlaces, type Lead } from "./places";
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

function audit(lead: Lead) {
  const contact = lead.phone.replace(/\D/g, "");
  if (!lead.name.trim() || !lead.address.trim() || !lead.services.length) return "Inaceptable. Corrige esto: ficha o servicios incompletos.";
  if (lead.source !== "sample" && (!lead.mapsUrl || !/^(?:57)?3\d{9}$/.test(contact))) {
    return "Inaceptable. Corrige esto: confirma la ficha de origen y un móvil colombiano para el CTA de WhatsApp.";
  }
  return seal;
}

export async function launch(input: string) {
  const search = parseOrder(input);
  if (!search.sector || search.sector.length > 120 || !search.zone || search.zone.length > 100) {
    throw new Error("Escribe un sector y una zona de Bogotá.");
  }

  await runAgent("shepard", input, "Orden registrada para " + search.sector + " en " + search.zone + ".");
  const tracking = await db.activity.create({ data: { agent: "arthur", input, output: "", status: "running" } });
  let leads: Lead[];
  try {
    leads = (await searchPlaces(search)).filter((lead) => lead.source === "sample" || lead.phone.replace(/\D/g, "").length >= 7);
    const found = leads.length + " prospectos con contacto o fichas simuladas.";
    await runAgent("arthur", JSON.stringify(leads), found);
    await db.activity.update({ where: { id: tracking.id }, data: { status: "search", output: found } });
  } catch (error) {
    await db.activity.update({ where: { id: tracking.id }, data: { status: "error", output: "Falló la prospección." } });
    throw error;
  }

  await db.$transaction(leads.map((lead) => db.prospect.upsert({
    where: { slug: lead.slug }, update: {}, create: { ...lead, stage: "arthur" },
  })));
  if (!leads.length) return "La búsqueda terminó sin prospectos utilizables.";

  const slugs = leads.map((lead) => lead.slug);
  await runAgent("lara", JSON.stringify(leads.map(({ name, sector, services }) => ({ name, sector, services }))), "Propuestas sectoriales preparadas.");
  await db.prospect.updateMany({ where: { slug: { in: slugs }, stage: "arthur" }, data: { stage: "lara" } });

  const audited = leads.map((lead) => ({ lead, verdict: audit(lead) }));
  await db.prospect.updateMany({
    where: { slug: { in: slugs }, stage: "lara" },
    data: { stage: "kratos", verdict: "Revisión en curso." },
  });
  const review = await runAgent(
    "kratos",
    "Audita este lote. Empieza con «Inaceptable. Corrige esto:» si detectas un problema adicional que impida su entrega. " + JSON.stringify(audited),
    "Revisión completada.",
  );
  const veto = review.startsWith("Inaceptable. Corrige esto:") ? review : null;
  await db.$transaction(audited.map(({ lead, verdict }) => db.prospect.updateMany({
    where: { slug: lead.slug, stage: { in: ["arthur", "lara", "kratos"] } },
    data: { ...lead, verdict: verdict === seal ? veto ?? seal : verdict, stage: verdict === seal && !veto ? "ready" : "kratos" },
  })));
  const ready = await db.prospect.count({ where: { slug: { in: slugs }, stage: "ready", verdict: seal } });
  return ready + " de " + leads.length + " prospectos pasaron a aprobación.";
}

export async function snapshot() {
  const [prospects, counts, active] = await Promise.all([
    db.prospect.findMany({ orderBy: { updatedAt: "desc" } }),
    db.activity.groupBy({ by: ["agent"], where: { status: { in: ["done", "chat"] } }, _count: { _all: true } }),
    db.activity.findMany({ where: { status: { in: ["running", "chat-running"] }, createdAt: { gte: new Date(Date.now() - 90_000) } }, distinct: ["agent"], select: { agent: true } }),
  ]);
  return {
    prospects: prospects.map((entry) => ({ ...entry, approvedAt: entry.approvedAt?.toISOString() ?? null, updatedAt: entry.updatedAt.toISOString() })),
    agents: Object.fromEntries(Object.keys(roster).map((agent) => [
      agent, { count: counts.find((entry) => entry.agent === agent)?._count._all ?? 0, busy: active.some((entry) => entry.agent === agent) },
    ])),
  };
}
