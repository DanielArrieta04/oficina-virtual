import "dotenv/config";
import { defineConfig } from "prisma/config";

const configured = process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/sqlite.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url: configured?.startsWith("file:") ? configured : "file:./prisma/dev.db" },
});
