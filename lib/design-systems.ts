import { readFile, readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { demoLayouts, isDemoLayout, type DemoLayout } from "./demo-layout";
import { normalize } from "./catalog";

type SurfaceRhythm = { stage: string; stageInk: string; stageCard: string; band: string; bandInk: string; bandCard: string };

type DesignTokens = {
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
  colorScheme: "light" | "dark";
  fontHeading?: string;
  fontBody?: string;
  actionBg: string;
  actionText: string;
  cardRadius: string;
  pillRadius: string;
  surfaceRhythm?: SurfaceRhythm;
  preferredLayout: DemoLayout;
};

export type DesignSystem = { slug: string; title: string; tokens: DesignTokens; rules: string };

const legacyFiles: Partial<Record<DemoLayout, string>> = {
  editorial: "editorial-gastro", bento: "swift-fintech", swift: "swift-fintech",
  estudio: "blueprint-studio", nocturno: "dark-luxury",
};

const slugify = (value: string) => normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function tableTokens(markdown: string) {
  const entries = new Map<string, string>();
  for (const row of markdown.split(/\r?\n/)) {
    if (!row.startsWith("|")) continue;
    const [, , value, token] = row.split("|").map((cell) => cell.trim().replace(/^`|`$/g, ""));
    if (token?.startsWith("--") && value) entries.set(token, value);
  }
  return entries;
}

const sans = "Inter, system-ui, -apple-system, sans-serif";
const serif = "Georgia, 'Times New Roman', serif";
const mono = "ui-monospace, SFMono-Regular, Consolas, monospace";

function typography(markdown: string) {
  const stacks = [...markdown.matchAll(/^- \*\*([^*]+)\*\*([^\r\n]*?)Font stack:\s*([^\r\n]+)$/gm)];
  const headline = markdown.match(/^\|\s*(?:hero|hero-heading|hero-title)\s*\|\s*([^|]+)\|[^|]+\|[^|]+\|[^|]+\|\s*([^|]+)\|/im);
  const heading = stacks.find((match) => match[1] === headline?.[1].trim())
    ?? stacks.find((match) => /headlines|headings|promises/i.test(match[2]));
  const body = stacks.find((match) => /body|navigation|descriptions/i.test(match[2]))
    ?? stacks.find((match) => /sans-serif/i.test(match[3]));
  const notes = markdown.match(/^##\s+Typography\s*\r?\n([\s\S]*?)(?=^##\s|$(?![\s\S]))/im)?.[1] ?? "";
  const fallback = /\b(?:sans-serif|grotes[ck]|SF Pro|Inter)\b/i.test(notes) ? sans
    : /\b(?:mono|monospace)\b/i.test(notes) ? mono
    : /\bserif\b/i.test(notes) ? serif : undefined;
  return {
    fontHeading: heading?.[3].trim().replace(/\.$/, "") ?? (fallback === mono ? sans : fallback),
    fontBody: body?.[3].trim().replace(/\.$/, "") ?? fallback,
    tracking: headline?.[2].trim(),
  };
}

function fontStack(value: string) {
  if (!value || /(?:^|,)\s*(?:serif|sans-serif|monospace|system-ui|ui-serif|ui-sans-serif|ui-monospace)\s*$/i.test(value)) return value || undefined;
  const family = /mono|consolas|menlo/i.test(value) ? "monospace"
    : /serif|georgia|times|garamond|signifier|newsreader/i.test(value) && !/sans-serif/i.test(value) ? "serif" : "sans-serif";
  return value + ", " + family;
}


function sectionCss(markdown: string, section: RegExp) {
  const sections = markdown.split(/^#{3,6}\s+/m);
  const match = sections.find((part) => section.test(part.split(/\r?\n/, 1)[0]));
  const declarations = match?.match(/^\*\*CSS:\*\*\s*`([^`]+)`/m)?.[1] ?? "";
  return Object.fromEntries(declarations.split(";").flatMap((declaration) => {
    const [key, value] = declaration.split(":").map((part) => part.trim());
    return key && value ? [[key, value]] : [];
  }));
}

function radiusFor(markdown: string, element: "cards" | "pills") {
  return markdown.split(/\r?\n/).map((line) => line.split("|").map((cell) => cell.trim().replace(/^`|`$/g, "")))
    .find((cells) => cells[2]?.toLowerCase() === element && /^\d+(?:\.\d+)?(?:px|rem|%)$/.test(cells[3] ?? ""))?.[3];
}


function isDarkHex(color: string) {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return false;
  const [red, green, blue] = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16));
  return red * .2126 + green * .7152 + blue * .0722 < 105;
}

function parseSystem(filename: string, markdown: string): DesignSystem {
  const slug = slugify(basename(filename, ".md"));
  const block = markdown.match(/```json\s+([\s\S]+?)```/i);
  const raw: unknown = block ? JSON.parse(block[1]) : null;
  const values = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const table = tableTokens(markdown);
  const fonts = typography(markdown);
  const button = sectionCss(markdown, /^primary (?:button|action|cta)\b/i);
  const stage = sectionCss(markdown, /\b(?:black|dark) stage\b/i);
  const chapter = sectionCss(markdown, /\bcharcoal chapter\b/i);
  const band = sectionCss(markdown, /\blight .*(?:band|conversion|trust)\b/i);
  const bandCard = sectionCss(markdown, /\b(?:white|light) card\b/i);
  const token = (key: string, fallback: string, ...aliases: string[]) => {
    const explicit = values[key];
    if (typeof explicit === "string" && explicit.trim()) return explicit.trim();
    return table.get("--" + key) ?? aliases.map((alias) => table.get(alias)).find(Boolean) ?? fallback;
  };

  const paper = token("paper", "#F5F5F7", "--color-canvas", "--color-background", "--color-paper");
  const dark = token("colorScheme", isDarkHex(paper) ? "dark" : "light") === "dark";
  const ink = token("ink", dark ? "#F3EEE6" : "#202126", "--color-heading", "--color-ink", "--color-text");
  const accent = token("accent", dark ? ink : "#059669", "--color-primary", "--color-accent", ...(dark ? ["--color-white"] : []));
  const declaredRhythm = values.surfaceRhythm && typeof values.surfaceRhythm === "object" && !Array.isArray(values.surfaceRhythm)
    ? values.surfaceRhythm as Record<string, unknown> : {};
  const rhythmValue = (key: keyof SurfaceRhythm, fallback: string) => {
    const value = declaredRhythm[key];
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  };
  const hasRhythm = Boolean(band.background && isDarkHex(stage.background ?? paper) && !isDarkHex(band.background))
    || typeof declaredRhythm.band === "string";
  const surfaceRhythm = hasRhythm ? {
    stage: rhythmValue("stage", stage.background ?? paper),
    stageInk: rhythmValue("stageInk", stage.color ?? ink),
    stageCard: rhythmValue("stageCard", chapter.background ?? "#1D1D1F"),
    band: rhythmValue("band", band.background ?? "#F5F5F7"),
    bandInk: rhythmValue("bandInk", band.color ?? "#1D1D1F"),
    bandCard: rhythmValue("bandCard", bandCard.background ?? "#FFFFFF"),
  } : undefined;
  const overview = markdown.split(/^##\s+/m).slice(0, 2).join(" ");
  const cinematic = /\b(?:cinematic|hardware|object-led|product.stage)\b/i.test(overview) && (dark || hasRhythm);
  const declaredLayout = values.preferredLayout ?? values.layout;
  const declaredLayouts = Array.isArray(values.layouts) ? values.layouts.filter(isDemoLayout) : [];
  const preferredLayout = isDemoLayout(declaredLayout) ? declaredLayout
    : declaredLayouts[0] ?? (cinematic || hasRhythm ? "cinematic" : dark ? "nocturno" : fonts.fontHeading && /serif$/.test(fonts.fontHeading) && !/sans-serif$/.test(fonts.fontHeading) ? "editorial" : "bento");
  const layouts = [...new Set([preferredLayout, ...declaredLayouts])];
  const bodyFont = fontStack(token("fontBody", token("bodyFont", fonts.fontBody || ""), "--font-body"));
  const headingFont = fontStack(token("fontHeading", token("headingFont", fonts.fontHeading || token("fontFamily", "")), "--font-heading"));
  const buttonInk = token("buttonInk", isDarkHex(accent) ? "#FFFFFF" : "#141414", "--color-button-text", ...(dark ? ["--color-black"] : []));
  const texture = values.texture;
  return {
    slug,
    title: markdown.match(/^#\s+(.+)$/m)?.[1].trim() || basename(filename, ".md"),
    rules: markdown.replace(block?.[0] ?? "", "").trim(),
    tokens: {
      paper, ink, accent,
      accentText: token("accentText", dark ? accent : ink, "--color-accent-text"),
      buttonInk,
      surface: token("surface", dark ? "#16161A" : "#FFFFFF", "--color-panel", "--color-surface"),
      line: token("line", dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.08)", "--color-dark-edge", "--color-light-rule", "--color-border"),
      radius: token("radius", "16px", "--radius-card"),
      tracking: token("tracking", fonts.tracking || "-0.04em", "--tracking-heading"),
      fontHeading: headingFont ?? (bodyFont?.endsWith("monospace") ? sans : bodyFont),
      fontBody: bodyFont,
      actionBg: token("actionBg", button.background ?? accent, "--color-action-bg", "--color-blue"),
      actionText: token("actionText", button.color ?? buttonInk, "--color-action-text"),
      cardRadius: token("cardRadius", radiusFor(markdown, "cards") ?? bandCard["border-radius"] ?? token("radius", "16px"), "--radius-card"),
      pillRadius: token("pillRadius", radiusFor(markdown, "pills") ?? button["border-radius"] ?? "7px", "--radius-pill"),
      preferredLayout, surfaceRhythm,
      texture: texture === "paper" || texture === "blueprint" || texture === "reeded" ? texture : "none",
      colorScheme: dark ? "dark" : "light",
      layouts,
    },
  };
}

export async function listDesignSystems() {
  const directory = join(process.cwd(), "design-systems");
  const entries = await readdir(directory, { withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile() && /\.md$/i.test(entry.name)).map((entry) => entry.name).sort();
  return Promise.all(files.map(async (file) => parseSystem(file.replace(/\.md$/i, ".md"), await readFile(join(directory, file), "utf8"))));
}

function systemForLayout(systems: DesignSystem[], layout: DemoLayout) {
  return systems.find((system) => system.slug === legacyFiles[layout] && system.tokens.layouts.includes(layout))
    ?? systems.find((system) => system.tokens.layouts.includes(layout));
}

export function pickDesignSystem(systems: DesignSystem[], fallback: DemoLayout, requested?: string, saved?: string) {
  const [name, variant] = requested?.split(":", 2) ?? [];
  const explicit = name && systems.find((system) => system.slug === slugify(name));
  const previous = saved && systems.find((system) => system.slug === saved);
  const legacy = isDemoLayout(requested) ? requested : null;
  const system = explicit || (legacy && systemForLayout(systems, legacy)) || previous || systemForLayout(systems, fallback) || systems[0];
  if (!system) throw new Error("Agrega al menos un archivo Markdown a design-systems/.");
  const candidate = explicit ? variant : legacy ?? fallback;
  const layout = isDemoLayout(candidate) && system.tokens.layouts.includes(candidate) ? candidate : system.tokens.layouts[0];
  return { system, layout, selected: designOption(system, layout) };
}

function designOption(system: DesignSystem, layout: DemoLayout) {
  return system.tokens.layouts[0] === layout ? system.slug : system.slug + ":" + layout;
}

export function designSystemsForSector(systems: DesignSystem[], sector: string) {
  const category = normalize(sector);
  const preferred = /ferreter|industr|suministro/.test(category) ? ["industrial-supply", "blueprint-studio"]
    : /arquitect|construc|inmobili|remodel/.test(category) ? ["blueprint-studio"]
    : /odont|clinic|estetic|salud|medic|wellness/.test(category) ? ["swift-fintech", "apple-com-design"]
    : /restaura|gastro|cafe|bistro|hotel|comida|\bbar\b/.test(category) ? ["editorial-gastro", "dark-luxury"]
    : null;
  if (!preferred) return systems;
  const matches = systems.filter(({ slug }) => preferred.includes(slug));
  return matches.length ? matches : systems.filter(({ tokens }) => tokens.preferredLayout !== "cinematic");
}


export function designOptions(systems: DesignSystem[]) {
  return systems.flatMap((system) => system.tokens.layouts.map((layout, index) => ({
    value: designOption(system, layout),
    label: index === 0 ? system.title : system.title + " · " + demoLayouts[layout],
  })));
}
