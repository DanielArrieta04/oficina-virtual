import { db } from "@/lib/db";
import { isCommercialStatus } from "@/lib/growth";
import { body, failure } from "@/lib/http";

export async function POST(request: Request) {
  const { slug, status } = await body(request);
  if (typeof slug !== "string" || !slug.trim() || slug.length > 255 || !isCommercialStatus(status)) {
    return failure("Indica una ficha y un estado comercial válido.");
  }
  const saved = await db.prospect.updateMany({ where: { slug, stage: "ready" }, data: { commercialStatus: status } });
  if (!saved.count) return failure("La demo debe estar en Listos para el Va.", 409);
  return Response.json({ status });
}
