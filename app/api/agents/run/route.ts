import { chatWith, designProspect, launch, snapshot } from "@/lib/agents";
import { body, failure } from "@/lib/http";
import { isAgent } from "@/lib/roster";

export async function GET() {
  return Response.json(await snapshot());
}

export async function POST(request: Request) {
  const { agent, input, mission, slug, regenerate } = await body(request);
  if (agent === "lara" && typeof slug === "string" && slug.length > 0 && slug.length <= 255) {
    try {
      const result = await designProspect(slug, regenerate === true);
      return result === null ? failure("Prospecto no encontrado.", 404) : Response.json(result);
    } catch (error) {
      return failure(error instanceof Error ? error.message : "Falló la propuesta.", 502);
    }
  }
  if (!isAgent(agent) || typeof input !== "string" || !input.trim() || input.length > 1500 || (mission === true && agent !== "shepard")) {
    return failure("Indica un agente y una instrucción de hasta 1.500 caracteres.");
  }
  try {
    const output = mission === true ? await launch(input.trim()) : await chatWith(agent, input.trim());
    return Response.json({ output });
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Falló la ejecución.", 502);
  }
}
