import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DemoLayout } from "./demo-layout";

const files: Record<DemoLayout, string> = {
  editorial: "editorial-gastro",
  swift: "swift-fintech",
  bento: "swift-fintech",
  estudio: "blueprint-studio",
  nocturno: "dark-luxury",
};

type VenueTokens = {
  paper: string;
  ink: string;
  accent: string;
  accentText: string;
  buttonInk: string;
  surface: string;
  line: string;
  radius: string;
  tracking: string;
  texture: "paper" | "blueprint" | "reeded" | "none";
  layouts: DemoLayout[];
};

export async function venueDesign(layout: DemoLayout) {
  const id = files[layout];
  const markdown = await readFile(join(process.cwd(), "design-systems", id + ".md"), "utf8");
  const block = markdown.match(/```json\s+([\s\S]+?)```/);
  if (!block) throw new Error("El sistema de diseño " + id + " no tiene un bloque de tokens.");
  const tokens = JSON.parse(block[1]) as VenueTokens;
  if (!tokens.layouts.includes(layout)) throw new Error("El sistema " + id + " no admite " + layout + ".");
  return { id, markdown, tokens };
}
