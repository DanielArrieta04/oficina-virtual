import { db } from "../lib/db";
import { samples } from "../lib/catalog";
import { seal } from "../lib/roster";

async function seed() {
  for (const sample of samples) {
    await db.prospect.upsert({
      where: { slug: sample.slug },
      update: {},
      create: { ...sample, source: "sample", verdict: sample.stage === "ready" ? seal : null },
    });
  }
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => db.$disconnect());
