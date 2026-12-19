import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import Database from "better-sqlite3";
import { resolve } from "node:path";
import { Prisma, PrismaClient, type DemoMetric, type Prospect } from "../generated/prisma/client";

const metricsFields = ["views", "whatsappClicks", "mapsClicks", "formSubmits"] as const;
const json = (value: Prisma.JsonValue) => value === null ? Prisma.DbNull : value;

type SqliteProspect = Omit<Prospect, "demoCopy" | "hours" | "openingPeriods" | "services" | "approvedAt" | "updatedAt"> & {
  demoCopy: string | null;
  hours: string | null;
  openingPeriods: string | null;
  services: string;
  approvedAt: string | number | null;
  updatedAt: string | number;
};

function parseDate(value: string | number) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error("Fecha SQLite inválida.");
  return date;
}

function readSource() {
  const local = new Database(resolve(process.env.SQLITE_SOURCE || "prisma/dev.db"), {
    readonly: true,
    fileMustExist: true,
  });
  try {
    return local.transaction(() => {
      const entries = local.prepare<[], SqliteProspect>(`
        SELECT slug, name, zone, sector, address, phone, website, whatsappOverride, rating, reviews,
               source, mapsUrl, diagnosis, diagnosticoComercial, commercialStatus, latitude, longitude,
               placeType, stage, verdict, approvedAt, updatedAt,
               json(services) AS services, json(demoCopy) AS demoCopy,
               json(hours) AS hours, json(openingPeriods) AS openingPeriods
        FROM Prospect
      `).all();
      const metrics = local.prepare<[], DemoMetric>(
        "SELECT slug, views, whatsappClicks, mapsClicks, formSubmits FROM DemoMetric",
      ).all();
      const parseJson = (value: string | null): Prisma.JsonValue => value === null ? null : JSON.parse(value);
      const prospects = entries.map((entry): Prospect => ({
        ...entry,
        approvedAt: entry.approvedAt === null ? null : parseDate(entry.approvedAt),
        updatedAt: parseDate(entry.updatedAt),
        services: parseJson(entry.services),
        demoCopy: parseJson(entry.demoCopy),
        hours: parseJson(entry.hours),
        openingPeriods: parseJson(entry.openingPeriods),
      }));
      return { prospects, metrics };
    })();
  } finally {
    local.close();
  }
}

async function run() {
  const dryRun = process.argv.includes("--dry-run");
  const target = process.env.DATABASE_URL;
  if (!dryRun && !/^postgres(?:ql)?:\/\//.test(target || "")) {
    throw new Error("Configura DATABASE_URL con la conexión PostgreSQL de destino.");
  }

  const { prospects, metrics } = readSource();
  const demos = prospects.filter((entry) => entry.demoCopy !== null).length;
  console.log(`SQLite: ${prospects.length} fichas, ${demos} demos guardadas y ${metrics.length} filas de métricas.`);
  if (dryRun) return;

  const cloud = new PrismaClient({ adapter: new PrismaPg({ connectionString: target }) });
  try {
    await cloud.$transaction(async (tx) => {
      for (const prospect of prospects) {
        const { slug, demoCopy, hours, openingPeriods, services, ...fields } = prospect;
        const data = {
          ...fields,
          demoCopy: json(demoCopy),
          hours: json(hours),
          openingPeriods: json(openingPeriods),
          services: services === null ? Prisma.JsonNull : services,
        };
        await tx.prospect.upsert({ where: { slug }, create: { slug, ...data }, update: {} });
        await tx.prospect.updateMany({
          where: { slug, updatedAt: { lt: prospect.updatedAt } },
          data: { ...data, ...(demoCopy === null ? { demoCopy: undefined } : {}) },
        });
      }

      for (const entry of metrics) {
        const { slug } = entry;
        await tx.demoMetric.upsert({ where: { slug }, create: entry, update: {} });
        for (const field of metricsFields) {
          await tx.demoMetric.updateMany({
            where: { slug, [field]: { lt: entry[field] } },
            data: { [field]: entry[field] },
          });
        }
      }
    }, { timeout: 120_000 });
    console.log("Importación a PostgreSQL confirmada.");
  } finally {
    await cloud.$disconnect();
  }
}

run().catch((error: unknown) => {
  // Driver errors may embed connection strings. Report only a safe database error code.
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? " (" + error.code + ")" : "";
  const preflight = error instanceof Error && error.message.startsWith("Configura DATABASE_URL") ? error.message : "";
  console.error(preflight || "Falló la importación" + code + ". Revisa la ruta SQLite, el esquema y la conexión PostgreSQL.");
  process.exitCode = 1;
});
