import { PrismaPg } from "@prisma/adapter-pg";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { PrismaClient } from "../generated/prisma/client";

function connect() {
  const url = process.env.DATABASE_URL?.trim();
  if (url && /^postgres(?:ql)?:\/\//.test(url)) {
    return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  }
  // Next loads route modules during build without making any database queries.
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) {
    return new PrismaClient({
      adapter: new PrismaPg({ connectionString: "postgresql://127.0.0.1:1/hq_build" }),
    });
  }
  throw new Error("Configura DATABASE_URL con una conexión PostgreSQL de Neon o del servidor local.");
}

const globalDb = globalThis as typeof globalThis & { hqDb?: PrismaClient };
export const db = globalDb.hqDb ?? connect();
if (process.env.NODE_ENV !== "production") globalDb.hqDb = db;
