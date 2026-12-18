import { normalize } from "./catalog";

export const demoLayouts = {
  editorial: "Editorial inmersivo",
  bento: "Bento moderno",
  estudio: "Estudio arquitectónico",
  nocturno: "Dark luxury",
} as const;

export type DemoLayout = keyof typeof demoLayouts;
export const isDemoLayout = (value: unknown): value is DemoLayout =>
  typeof value === "string" && Object.hasOwn(demoLayouts, value);

export function recommendLayout(sector: string, name: string): DemoLayout {
  const category = normalize(sector);
  const identity = normalize(name);
  if (/arquitect|construc|inmobili|remodel|taller/.test(category)) return "estudio";
  if (/odont|clinica|estetic|salud|medic|wellness|bienestar/.test(category)) return "bento";
  if (/barber|de autor|coctel|discoteca|estudio/.test(category) || /\b(de autor|barberia|cocktail)\b/.test(identity)) return "nocturno";
  if (/restaura|gastr|cafe|bistro|bar\b|comida/.test(category)) return "editorial";
  return "bento";
}
