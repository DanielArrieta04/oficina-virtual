import { readProfile, saveProfile } from "@/lib/agents";
import { db } from "@/lib/db";
import { body, failure } from "@/lib/http";
import { isAgent } from "@/lib/roster";

type Context = { params: Promise<{ agent: string }> };

export async function GET(_: Request, { params }: Context) {
  const { agent } = await params;
  if (!isAgent(agent)) return failure("Agente no encontrado.", 404);
  const [profile, activity] = await Promise.all([
    readProfile(agent),
    db.activity.findMany({
      where: { agent, status: { in: ["chat", "chat-error"] } }, orderBy: { createdAt: "desc" }, take: 30,
      select: { id: true, input: true, output: true },
    }),
  ]);
  return Response.json({ profile, activity: activity.reverse() });
}

export async function PUT(request: Request, { params }: Context) {
  const { agent } = await params;
  const { profile } = await body(request);
  if (!isAgent(agent)) return failure("Agente no encontrado.", 404);
  if (typeof profile !== "string" || !profile.trim() || profile.length > 12000) return failure("Escribe un perfil de hasta 12.000 caracteres.");
  await saveProfile(agent, profile);
  return Response.json({ saved: true });
}
