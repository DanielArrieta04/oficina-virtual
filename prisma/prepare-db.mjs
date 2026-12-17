import "dotenv/config";
import { closeSync, openSync } from "node:fs";
import { fileURLToPath } from "node:url";

const url = process.env.DATABASE_URL || "file:./prisma/dev.db";
const file = url.startsWith("file:///") ? fileURLToPath(url) : url.slice(5).split("?")[0];

// Initialize the local file before Prisma's schema engine opens it on Windows.
if (url.startsWith("file:") && file && file !== ":memory:") {
  closeSync(openSync(file, "a"));
}
