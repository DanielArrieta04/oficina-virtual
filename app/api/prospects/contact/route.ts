import { db } from "@/lib/db";
import { body, failure } from "@/lib/http";
import { canEditContact, mapsLink, whatsappNumber } from "@/lib/contact";
import { auditSavedDemo } from "@/lib/agents";

export async function POST(request: Request) {
  const { slug, whatsapp, maps } = await body(request);
  if (typeof slug !== "string" || slug.length > 255 || !slug.trim()
    || typeof whatsapp !== "string" || whatsapp.length > 220 || typeof maps !== "string" || maps.length > 800) {
    return failure("Indica la ficha y sus datos de contacto.");
  }

  const number = whatsapp.trim() ? whatsappNumber(whatsapp) : null;
  const mapsUrl = maps.trim() ? mapsLink(maps.trim()) : null;
  if (whatsapp.trim() && !number) return failure("Escribe un número colombiano habilitado en WhatsApp o un enlace válido de wa.me.");
  if (maps.trim() && !mapsUrl) return failure("Pega un enlace HTTPS de la ficha de Google Maps.");

  const entry = await db.prospect.findUnique({ where: { slug } });
  if (!entry) return failure("Prospecto no encontrado.", 404);
  if (!canEditContact(entry)) return failure("La ficha no tiene una corrección de contacto pendiente.", 409);

  if (number || mapsUrl) {
    const updated = await db.prospect.updateMany({
      where: { slug, stage: "kratos", updatedAt: entry.updatedAt },
      data: { whatsappOverride: number ?? undefined, mapsUrl: mapsUrl ?? undefined },
    });
    if (!updated.count) return failure("La ficha cambió mientras la editabas. Vuelve a intentarlo.", 409);
  }


  try {
    const result = await auditSavedDemo(slug);
    return Response.json(result);
  } catch (error) {
    return failure("El contacto quedó guardado. " + (error instanceof Error ? error.message : "No se pudo completar la auditoría."), 502);
  }
}
