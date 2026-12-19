import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import type { Prospect } from "@/generated/prisma/client";
import { editorialCopy, genericDemoCopy, isDemoCopy } from "./demo-copy";
import { geminiKey } from "./gemini";
import { reviewDemo, writeDemo } from "./demo-agents";
import { commercialDiagnosis } from "./growth";
import { priority } from "./contact";
import { placeSeoDetails, rank, searchPlaces } from "./places";
import { parseOrder, type Search } from "./query";
import { seal, type Agent } from "./roster";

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
        where: { slug: lead.slug }, update: {
          hours: lead.hours, latitude: lead.latitude, longitude: lead.longitude, placeType: lead.placeType, openingPeriods: lead.openingPeriods,
        }, create: { ...lead, diagnosticoComercial: lead.diagnosticoComercial ?? commercialDiagnosis(lead), stage: "arthur" },
      })),
      db.activity.update({ where: { id: task.id }, data: { output: report, status: "prospected" } }),
    ]);
    return { prospects: prospects.map((lead) => ({ ...lead, priority: priority(lead.website), diagnosticoComercial: lead.diagnosticoComercial ?? commercialDiagnosis(lead) })), report };
  } catch (error) {
    const output = error instanceof Error ? error.message : "Falló la prospección.";
    await db.activity.update({ where: { id: task.id }, data: { output, status: "error" } });
    throw error;
  }
}

async function demoTask<T>(agent: "lara" | "kratos", name: string, action: (profile: string) => Promise<T>, summarize: (result: T) => string) {
  const task = await db.activity.create({ data: { agent, input: name, output: "", status: "running" } });
  try {
    const result = await action(await readProfile(agent));
    await db.activity.update({ where: { id: task.id }, data: { output: summarize(result), status: "done" } });
    return result;
  } catch (error) {
    await db.activity.update({ where: { id: task.id }, data: { output: "Se interrumpió la ejecución.", status: "error" } });
    throw error;
  }
}

async function generateDemo(entry: Prospect, regenerate: boolean) {
  const { copy, provider } = await demoTask("lara", entry.name,
    (profile) => writeDemo(entry, profile, regenerate), (result) => result.provider);
  const review = await demoTask("kratos", entry.name,
    (profile) => reviewDemo(entry, copy, profile, provider === "Gemini 2.5 Flash", regenerate),
    (result) => result.provider + " · " + result.verdict);
  const accepted = review.verdict === seal;
  const output = review.verdict + " · Lara: " + provider + " · Kratos: " + review.provider;
  if (regenerate && !accepted && entry.stage === "ready" && entry.demoCopy) {
    return { output: output + " · Se conservó la versión anterior.", updated: false, accepted: false };
  }
  const details = entry.source === "google" && (entry.latitude === null || !entry.openingPeriods) ? await placeSeoDetails(entry.slug) : undefined;
  const changes = await db.prospect.updateMany({
    where: { slug: entry.slug, updatedAt: entry.updatedAt },
    data: { demoCopy: copy, ...details, hours: entry.hours ? undefined : details?.hours, verdict: review.verdict, stage: accepted ? "ready" : "kratos", approvedAt: null },
  });
  if (!changes.count) throw new Error("La ficha cambió durante la revisión. Vuelve a intentarlo.");
  return { output, updated: true, accepted };
}

async function designAndReview(slugs: string[]) {
  const pending = await db.prospect.findMany({ where: { slug: { in: slugs } } });
  for (const entry of pending) {
    if (entry.stage === "ready" && entry.demoCopy) continue;
    await generateDemo(entry, false);
  }
  const ready = await db.prospect.count({ where: { slug: { in: slugs }, stage: "ready", verdict: seal } });
  return { ready };
}

export async function auditSavedDemo(slug: string) {
  const entry = await db.prospect.findUniqueOrThrow({ where: { slug } });
  if (entry.stage !== "kratos") throw new Error("La ficha cambió de etapa antes de la auditoría.");
  const copy = isDemoCopy(entry.demoCopy) && !genericDemoCopy(entry.demoCopy) ? entry.demoCopy : editorialCopy(entry);
  const review = await demoTask("kratos", entry.name,
    (profile) => reviewDemo(entry, copy, profile, Boolean(geminiKey()) && isDemoCopy(entry.demoCopy)),
    (result) => result.provider + " · " + result.verdict);
  const accepted = review.verdict === seal;
  const update = await db.prospect.updateMany({
    where: { slug, stage: "kratos", updatedAt: entry.updatedAt },
    data: { verdict: review.verdict, stage: accepted ? "ready" : "kratos" },
  });
  if (!update.count) throw new Error("La ficha cambió durante la auditoría. Vuelve a revisarla.");
  return { accepted, output: review.verdict };
}


export async function designProspect(slug: string, regenerate = false) {
  const prospect = await db.prospect.findUnique({ where: { slug } });
  if (!prospect) return null;
  if (!regenerate && prospect.stage === "ready" && prospect.demoCopy) {
    return { output: prospect.verdict ?? seal, updated: false, accepted: prospect.verdict === seal };
  }
  return generateDemo(prospect, regenerate);
}


export async function launch(input: string) {
  const search = parseOrder(input);
  if (!search.sector || search.sector.length > 120 || !search.zone || search.zone.length > 100) {
    throw new Error("Escribe un sector y una zona de Bogotá.");
  }
  await runAgent("shepard", input, "Orden registrada para " + search.sector + " en " + search.zone + ".");
  const { prospects, report } = await prospectSearch(search);
  if (!prospects.length) return report;
  const { ready } = await designAndReview(prospects.map(({ slug }) => slug));
  return ready + " de " + prospects.length + " prospectos pasaron a aprobación.";
}

export async function snapshot() {
  const [prospects, counts, active, completed, fieldLog] = await Promise.all([
    db.prospect.findMany({ orderBy: { updatedAt: "desc" }, include: { metrics: true } }),
    db.activity.groupBy({ by: ["agent"], where: { status: { in: ["done", "chat", "prospected"] } }, _count: { _all: true } }),
    db.activity.findMany({
      where: { status: { in: ["running", "chat-running"] }, createdAt: { gte: new Date(Date.now() - 90_000) } },
      orderBy: { createdAt: "desc" }, distinct: ["agent"],
      select: { agent: true, status: true, input: true, createdAt: true },
    }),
    db.activity.groupBy({ by: ["agent"], where: { status: { in: ["done", "prospected"] } }, _max: { createdAt: true } }),
    db.activity.findFirst({ where: { agent: "arthur", status: "prospected" }, orderBy: { createdAt: "desc" }, select: { output: true } }),
  ]);
  const activityFor = (agent: Agent) => {
    const work = active.find((entry) => entry.agent === agent);
    return {
      count: counts.find((entry) => entry.agent === agent)?._count._all ?? 0,
      busy: Boolean(work),
      task: work?.status === "chat-running" ? "Chat aislado" : work ? work.input.slice(0, 90) : null,
      since: work?.status === "running" ? work.createdAt.getTime() : null,
      completed: completed.find((entry) => entry.agent === agent)?._max.createdAt?.getTime() ?? null,
    };
  };
  return {
    fieldLog: fieldLog?.output ?? null,
    prospects: prospects.sort((a, b) => rank(a.website) - rank(b.website)).map((entry) => ({ ...entry, priority: priority(entry.website), diagnosticoComercial: entry.diagnosticoComercial ?? commercialDiagnosis(entry), approvedAt: entry.approvedAt?.toISOString() ?? null, updatedAt: entry.updatedAt.toISOString() })),
    agents: {
      shepard: activityFor("shepard"),
      arthur: activityFor("arthur"),
      lara: activityFor("lara"),
      kratos: activityFor("kratos"),
    },
  };
}
