import { db } from "@/lib/db";
import { body, failure } from "@/lib/http";
import { seal } from "@/lib/roster";

export async function POST(request: Request) {
  const { slug } = await body(request);
  if (typeof slug !== "string" || !slug.trim()) return failure("Indica qué demo deseas aprobar.");
  const where = { slug, stage: "ready", verdict: seal };
  await db.prospect.updateMany({ where: { ...where, approvedAt: null }, data: { approvedAt: new Date() } });
  const approved = await db.prospect.findFirst({ where });
  return approved?.approvedAt ? Response.json({ approved: true }) : failure("La demo requiere el sello de Kratos.", 409);
}
