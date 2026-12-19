import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
import { Prisma, PrismaClient } from "../generated/prisma/client";
import { PrismaClient as LocalClient } from "../generated/prisma-sqlite/client";

const metricsFields = ["views", "whatsappClicks", "mapsClicks", "formSubmits"] as const;
const json = (value: Prisma.JsonValue) => value === null ? Prisma.DbNull : value;

async function run() {
  const dryRun = process.argv.includes("--dry-run");
  const target = process.env.DATABASE_URL;
  if (!dryRun && !/^postgres(?:ql)?:\/\//.test(target || "")) {
    throw new Error("Configura DATABASE_URL con la conexión PostgreSQL de destino.");
  }

  const directory = await mkdtemp(join(tmpdir(), "hq-sqlite-export-"));
  const snapshot = join(directory, "snapshot.db");
  try {
    const source = new DatabaseSync(resolve(process.env.SQLITE_SOURCE || "prisma/dev.db"), { readOnly: true });
    try {
      await backup(source, snapshot);
    } finally {
      source.close();
    }

    const local = new LocalClient({
      adapter: new PrismaBetterSqlite3({ url: snapshot }),
    });
    const [prospects, metrics] = await Promise.all([
      local.prospect.findMany(),
      local.demoMetric.findMany(),
    ]).finally(() => local.$disconnect());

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
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

run().catch((error: unknown) => {
  // Driver errors may embed connection strings. Report only a safe database error code.
  const code = error instanceof Prisma.PrismaClientKnownRequestError ? " (" + error.code + ")" : "";
  const preflight = error instanceof Error && error.message.startsWith("Configura DATABASE_URL") ? error.message : "";
  console.error(preflight || "Falló la importación" + code + ". Revisa la ruta SQLite, el esquema y la conexión PostgreSQL.");
  process.exitCode = 1;
});
