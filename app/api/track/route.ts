import { db } from "@/lib/db";
import { isDemoEvent, trackFields } from "@/lib/demo-tracking";
import { body, failure } from "@/lib/http";

export async function POST(request: Request) {
  const { slug, event } = await body(request);
  if (typeof slug !== "string" || !slug.trim() || slug.length > 255 || !isDemoEvent(event)) {
    return failure("Indica una demo y un evento válido.");
  }
  const source = request.headers.get("referer");
  let editor = false;
  try { editor = Boolean(source && new URL(source, request.url).searchParams.get("editar") === "1"); } catch {}
  if (new URL(request.url).searchParams.get("editar") === "1" || editor) {
    return new Response(null, { status: 204 });
  }

  const entry = await db.prospect.findUnique({ where: { slug }, select: { source: true, stage: true } });
  if (!entry || (entry.source !== "sample" && entry.stage === "arthur")) return failure("Demo no encontrada.", 404);

  const metric = trackFields[event];
  await db.demoMetric.upsert({
    where: { slug },
    create: { slug, [metric]: 1 },
    update: { [metric]: { increment: 1 } },
  });
  return new Response(null, { status: 204 });
}
