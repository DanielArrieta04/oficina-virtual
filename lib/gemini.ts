import { demoLayouts } from "./demo-layout";

const model = "gemini-2.5-flash";

export const geminiKey = () => process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_PLACES_API_KEY?.trim();

export async function geminiJson(instructions: string, facts: unknown, schema: object, requireDedicatedKey = false): Promise<unknown> {
  const key = requireDedicatedKey ? process.env.GEMINI_API_KEY?.trim() : geminiKey();
  if (!key) throw new Error("Configura GEMINI_API_KEY en el .env de la oficina.");
  const request = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ parts: [{ text: JSON.stringify(facts) }] }],
      generationConfig: {
        responseMimeType: "application/json", responseJsonSchema: schema,
        temperature: 0.35, maxOutputTokens: 1800, thinkingConfig: { thinkingBudget: 0 },
      },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await request.json().catch(() => null);
  if (!request.ok) {
    const status = payload?.error?.status;
    throw new Error("Gemini HTTP " + request.status + (typeof status === "string" && /^[A-Z_]+$/.test(status) ? " · " + status : ""));
  }
  const parts: { text?: string; thought?: boolean }[] = payload?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter((part) => !part.thought).map((part) => part.text ?? "").join("");
  try { return JSON.parse(text); }
  catch { throw new Error("Gemini devolvió contenido JSON inválido."); }
}

const text = { type: "string" };
export const demoSchema = {
  type: "object", required: ["layout", "headline", "introduction", "services", "trust"],
  properties: {
    layout: { type: "string", enum: Object.keys(demoLayouts) },
    headline: text, introduction: text, trust: text,
    services: {
      type: "array", minItems: 3, maxItems: 4,
      items: { type: "object", required: ["title", "description"], properties: { title: text, description: text } },
    },
  },
};

export const reviewSchema = {
  type: "object", required: ["issues"],
  properties: { issues: { type: "array", maxItems: 4, items: text } },
};
