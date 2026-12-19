import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaClient as LocalClient } from "../generated/prisma-sqlite/client";

function connect() {
  const url = process.env.DATABASE_URL;
  if (url && /^postgres(?:ql)?:\/\//.test(url)) {
    return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  }
  if (process.env.VERCEL === "1" || (url && !url.startsWith("file:"))) {
    throw new Error("Configura DATABASE_URL con una conexión PostgreSQL.");
  }
  // Both schemas expose identical models. The database provider is their only difference.
  return new LocalClient({
    adapter: new PrismaBetterSqlite3({ url: url || "file:./prisma/dev.db" }),
  }) as unknown as PrismaClient;
}

const globalDb = globalThis as typeof globalThis & { hqDb?: PrismaClient };
export const db = globalDb.hqDb ?? connect();
if (process.env.NODE_ENV !== "production") globalDb.hqDb = db;
