import { readFile, readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { demoLayouts, isDemoLayout, type DemoLayout } from "./demo-layout";
import { normalize } from "./catalog";

type SurfaceRhythm = { stage: string; stageInk: string; stageCard: string; band: string; bandInk: string; bandCard: string };
type Texture = "paper" | "blueprint" | "reeded" | "glass" | "contour" | "none";
export type DesignTokens = {
  paper: string; ink: string; muted: string; accent: string; accentText: string; surface: string; line: string;
  actionBg: string; actionText: string; cardRadius: string; buttonRadius: string; tracking: string;
  fontHeading: string; fontBody: string; texture: Texture; colorScheme: "light" | "dark";
  baseLayout: DemoLayout; layouts: DemoLayout[]; surfaceRhythm?: SurfaceRhythm; sectionBg?: string; servicePresentation: "cards" | "accordion";
};
export type DesignSystem = { slug: string; title: string; tokens: DesignTokens; rules: string };

const legacyFiles: Partial<Record<DemoLayout, string>> = {
  editorial: "editorial-gastro", bento: "swift-fintech", swift: "swift-fintech",
  estudio: "blueprint-studio", nocturno: "dark-luxury",
};
const slugify = (value: string) => normalize(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const colorPattern = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{4}\b|#[0-9a-f]{3}\b|rgba?\([^()]+\)/gi;

const roles = {
  paper: /\b(?:bg|canvas|page background|body background|background|paper|fondo)\b/i,
  surface: /\b(?:surface|cards?|panel|raised|tile|tarjeta|superficie)\b/i,
  ink: /\b(?:foreground|ink|heading|text|texto)\b/i,
  muted: /\b(?:muted|secondary text|subtle text|quiet|recessive|secundario)\b/i,
  accent: /\b(?:accent|brand|primary|button|cta|action|acento|boton|btn)\b/i,
  line: /\b(?:border|divider|rule|hairline|edge|borde)\b/i,
} as const;
type Role = keyof typeof roles;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readTokens(markdown: string) {
  for (const block of markdown.matchAll(/(?:^|\n)\x60{3}json\s+([\s\S]+?)\x60{3}/gi)) {
    try {
      const values = record(JSON.parse(block[1]));
      if (Object.keys(values).some((key) => /^(?:tokens|layout|baseLayout|preferredLayout|layouts|paper|bg|background|canvas|ink|surface|accent|fontHeading|headingFont|cardRadius)$/.test(key))) {
        return { values: { ...values, ...record(values.tokens) }, block: block[0] };
      }
    } catch { /* Continue with narrative tokens when a JSON example is malformed. */ }
  }
  return { values: {}, block: "" };
}

function semanticColors(markdown: string) {
  const candidates = new Map<Role, { value: string; score: number }>();
  const names = new Map<string, string>();
  for (const line of markdown.split(/\r?\n/)) {
    const table = line.trim().startsWith("|");
    const cells = table ? line.split("|").map((cell) => cell.trim()) : [];
    const variable = /--([a-z][\w-]*)\s*:?\s*([^\r\n;|]+)/gi;
    for (const match of line.matchAll(variable)) {
      const value = match[2].match(colorPattern)?.[0];
      if (value) names.set(match[1].toLowerCase(), value);
    }
    for (const cell of cells) {
      const name = cell.match(/^\x60?--([\w-]+)\x60?$/)?.[1];
      const value = cells.find((part) => /^[\x60 ]*(?:#|rgba?\()/i.test(part))?.match(colorPattern)?.[0];
      if (name && value) names.set(name.toLowerCase(), value);
    }

    for (const [index, part] of line.split(";").entries()) {
      for (const match of part.matchAll(colorPattern)) {
        const value = match[0];
        const before = part.slice(0, match.index).replace(/[_-]/g, " ");
        const after = part.slice(match.index + value.length).split(/#[0-9a-f]{3,8}\b|rgba?\(/i, 1)[0];
        const field = table ? cells.slice(1, 4).join(" ").replace(/[_-]/g, " ") : before.slice(-80);
        if (/gradient|shadow|stroke|border radius/i.test(field) && !table) continue;
        for (const [role, pattern] of Object.entries(roles) as [Role, RegExp][]) {
          if (!pattern.test(field) && !pattern.test(after.slice(0, 40))) continue;
          const direct = pattern.test(field);
          let score = direct ? 4 : 1;
          if (/--|\x60/.test(part.slice(0, match.index))) score += 2;
          if (table) score += 1;
          if (role === "paper" && /\b(?:canvas|page background|body background|bg)\b/i.test(field)) score += 4;
          if (role === "accent" && /\b(?:primary (?:action|cta)|brand|accent)\b/i.test(field + after)) score += 4;
          if (role === "paper" && /\b(?:card|section|pill|button|border|hero image|panel|primary cta)\b/i.test(field + after)) score -= 5;
          if (role === "ink" && /\b(?:muted|secondary|button|placeholder|border)\b/i.test(field + after)) score -= 5;
          if (role === "surface" && /\b(?:surface|card|panel|tile)\s+(?:background|blue|white)\b/i.test(field)) score += 4;
          if (index > 0 && !direct) score -= 1;
          if (score > (candidates.get(role)?.score ?? 0)) candidates.set(role, { value, score });
        }
      }
    }
  }
  return { candidates, names };
}

function colorChannels(color: string, under = [255, 255, 255]) {
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color)?.[1];
  let channels: number[];
  let alpha = 1;
  if (hex) {
    const expanded = hex.length < 5 ? [...hex].map((part) => part + part).join("") : hex;
    channels = [0, 2, 4].map((start) => parseInt(expanded.slice(start, start + 2), 16));
    if (expanded.length === 8) alpha = parseInt(expanded.slice(6), 16) / 255;
  } else {
    const parts = /^rgba?\(([^)]+)\)$/i.exec(color)?.[1].trim().split(/[\s,\/]+/);
    if (!parts || parts.length < 3 || parts.length > 4 || parts.some((part) => !/^(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(part))) return null;
    channels = parts.slice(0, 3).map((part) => Math.min(255, parseFloat(part) * (part.endsWith("%") ? 2.55 : 1)));
    if (parts[3]) alpha = Math.min(1, parseFloat(parts[3]) * (parts[3].endsWith("%") ? .01 : 1));
  }
  return channels.map((channel, index) => channel * alpha + under[index] * (1 - alpha));
}

function luminance(color: string, background?: string) {
  const under = background ? colorChannels(background) ?? undefined : undefined;
  return colorChannels(color, under)?.reduce((sum, channel, index) => {
    const s = channel / 255;
    return sum + (s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][index];
  }, 0) ?? 1;
}

function readable(color: string, against: string[]) {
  return against.every((background) => {
    const a = luminance(color, background);
    const b = luminance(background);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 4.5;
  });
}

const googleFamilies: Record<string, string> = {
  Inter: "400;500;600;700", "Instrument Serif": "400", "Playfair Display": "400;600;700", Fraunces: "400;600;700",
  "Space Grotesk": "400;500;600;700", "Plus Jakarta Sans": "400;500;600;700", "DM Sans": "400;500;600;700",
  Sora: "400;500;600;700", Syne: "400;500;600;700", Outfit: "400;500;600;700", Manrope: "400;500;600;700",
  "JetBrains Mono": "400;500;600;700", Lora: "400;500;600;700", "Cormorant Garamond": "400;500;600;700",
  "IBM Plex Sans": "400;500;600;700", Newsreader: "400;500;600;700",
};
const sans = "Inter, system-ui, sans-serif";

function typography(markdown: string) {
  const rows = markdown.split(/\r?\n/).filter((line) => /font|headlines?|headings?|typography|tipograf|fuente|serif|\bbody\b|--sans|^\|\s*hero\b/i.test(line));
  const recipe = rows.find((line) => /^\|\s*hero\s*\|/i.test(line))?.split("|")[2]?.trim();
  const heading = rows.find((line) => recipe && line.startsWith("- **" + recipe + "**"))
    ?? rows.find((line) => /Font stack:/i.test(line) && /headlines|promises|chapter headings/i.test(line))
    ?? rows.find((line) => /^\s*[-*]\s*(?:\*\*)?(?:headlines?|heading fonts?|display fonts?)\s*[:*]/i.test(line))
    ?? rows.find((line) => /--serif/i.test(line) && /"/.test(line));
  const body = rows.find((line) => /Font stack:/i.test(line) && /body|navigation|descriptions/i.test(line) && line !== heading)
    ?? rows.find((line) => /^\s*[-*]\s*(?:\*\*)?(?:(?:ui and )?body|body font|text font)\s*[:*]/i.test(line))
    ?? rows.find((line) => /--sans/i.test(line) && /"/.test(line));
  const stack = (line?: string) => {
    if (!line) return undefined;
    const declared = line.match(/Font stack:\s*(.+)$/i)?.[1];
    if (declared) return declared.trim().replace(/\.$/, "");
    const quotes = [...line.matchAll(/"([^"]+)"/g)].map((match) => match[1].replace(/ (?:Medium|Regular|Bold)$/i, ""));
    const found = Object.keys(googleFamilies).filter((font) => new RegExp("\\b" + font + "\\b", "i").test(line));
    return [...new Set([...quotes, ...found])].join(", ") || undefined;
  };
  const headings = stack(heading) ?? stack(rows.find((line) => /--serif/.test(line)));
  const bodyFont = stack(body) ?? stack(rows.find((line) => /--sans/.test(line)));
  const hints = rows.join(" ");
  return {
    heading: headings ?? (/\bserif\b/i.test(hints.replace(/sans-serif/gi, "")) && !/neo-grotes/i.test(hints) ? "Georgia, serif" : undefined),
    body: bodyFont,
    tracking: rows.find((line) => /^\|\s*hero\b/i.test(line))?.split("|")[5]?.trim(),
  };
}

function fontStack(value: string, fallback: string) {
  if (!value) return fallback;
  if (/(?:^|,)\s*(?:serif|sans-serif|monospace|system-ui|ui-serif|ui-sans-serif|ui-monospace)\s*$/i.test(value)) return value;
  const generic = /mono|consolas|menlo/i.test(value) ? "monospace"
    : /serif|georgia|garamond|signifier|newsreader|fraunces|lora|orleans|playfair/i.test(value) && !/sans-serif/i.test(value) ? "serif" : "sans-serif";
  return value + ", " + generic;
}

export function designFontStylesheet(tokens: DesignTokens) {
  const url = new URL("https://fonts.googleapis.com/css2");
  for (const family of new Set([tokens.fontHeading, tokens.fontBody].flatMap((font) => font.split(",").map((part) => part.trim().replace(/^['"]|['"]$/g, ""))))) {
    if (Object.hasOwn(googleFamilies, family)) url.searchParams.append("family", family + ":wght@" + googleFamilies[family]);
  }
  if (!url.searchParams.has("family")) return undefined;
  url.searchParams.set("display", "swap");
  return url.href;
}

function sectionCss(markdown: string, section: RegExp) {
  const part = markdown.split(/^#{2,6}[ \t]+/m).find((chunk) => section.test(chunk.split(/\r?\n/, 1)[0]));
  const declarations = part?.match(/\*\*CSS:\*\*\s*\x60([^\x60]+)\x60/i)?.[1] ?? "";
  return Object.fromEntries(declarations.split(";").flatMap((item) => {
    const [key, ...value] = item.trim().split(":");
    return key && value.length ? [[key.trim(), value.join(":").trim()]] : [];
  }));
}

const radiusPattern = /(?:^|\W)(0|(?:\d+(?:\.\d+)?)(?:px|rem|%))\b/i;

function readRadius(markdown: string, kind: "cards" | "buttons") {
  const target = kind === "cards" ? /\bcards?\b/i : /\b(?:buttons?|pills?|cta)\b/i;
  const sections = markdown.split(/\r?\n/);
  for (const line of sections) {
    const row = line.trim().split("|");
    if (row.length > 3 && target.test(row[2]) && radiusPattern.test(row[3])) return row[3].trim().replace(/\x60/g, "");
    if (target.test(line) && /\bradii?\b|\bradius\b/i.test(line)) {
      const found = line.match(/(?:border-radius|radius|radii)\s*[:\x60 ]*(0|\d+(?:\.\d+)?(?:px|rem|%))/i)?.[1]
        ?? line.slice(line.search(target)).match(radiusPattern)?.[1];
      if (found) return found;
    }
  }
}

function normalizeLayout(value: unknown): DemoLayout | null {
  if (isDemoLayout(value)) return value;
  if (value === "architectural" || value === "blueprint") return "estudio";
  if (value === "dark-luxury") return "nocturno";
  if (value === "cinematic-stage") return "cinematic";
  return null;
}

function parseSystem(filename: string, markdown: string): DesignSystem {
  const slug = slugify(basename(filename, ".md"));
  const { values, block } = readTokens(markdown);
  const { candidates, names } = semanticColors(markdown);
  const fonts = typography(markdown);
  const action = sectionCss(markdown, /^primary (?:button|action|cta)\b/i);
  const stage = sectionCss(markdown, /\b(?:black|dark) stage\b/i);
  const chapter = sectionCss(markdown, /\bcharcoal chapter\b/i);
  const band = sectionCss(markdown, /\blight .*(?:band|conversion|trust)\b/i);
  const bandCard = sectionCss(markdown, /\b(?:white|light) card\b/i);
  const token = (keys: string[], fallback = "") => keys.map((key) =>
    typeof values[key] === "string" && values[key].trim() ? values[key].trim() : names.get(key.toLowerCase())).find(Boolean) ?? fallback;
  const color = (keys: string[], fallback: string) => {
    const value = token(keys, fallback);
    return colorChannels(value) ? value : fallback;
  };
  const semantic = (role: Role, fallback: string) => candidates.get(role)?.value ?? fallback;

  const paper = color(["bg", "paper", "background", "canvas", "color-canvas", "color-background", "color-paper"], semantic("paper", "#F5F5F7"));
  const dark = luminance(paper) < .25;
  const surfaceGuess = color(["surface", "card", "panel", "color-panel", "color-surface"], semantic("surface", dark ? "#1D1D1F" : "#FFFFFF"));
  const surface = (luminance(surfaceGuess, paper) < .25) === dark ? surfaceGuess : dark ? "#1D1D1F" : "#FFFFFF";
  const textFallback = dark ? "#F5F5F7" : "#111827";
  const inkGuess = color(["text", "ink", "foreground", "color-heading", "color-ink", "color-text"], semantic("ink", textFallback));
  const ink = readable(inkGuess, [paper, surface]) ? inkGuess
    : readable(textFallback, [paper, surface]) ? textFallback : dark ? "#FFFFFF" : "#000000";
  const mutedGuess = color(["muted", "color-muted", "color-secondary"], semantic("muted", dark ? "#A9A9AF" : "#525B68"));
  const mutedFallback = dark ? "#A9A9AF" : "#525B68";
  const muted = readable(mutedGuess, [paper, surface]) ? mutedGuess : readable(mutedFallback, [paper, surface]) ? mutedFallback : ink;
  const accent = color(["accent", "primary", "button", "btn", "cta", "color-accent", "color-primary", "color-blue"], semantic("accent", dark ? ink : "#086552"));
  const actionBg = color(["actionBg", "action-bg", "color-action-bg"], action.background && colorChannels(action.background) ? action.background : accent);
  const actionGuess = color(["actionText", "action-text", "buttonInk", "color-action-text"], action.color && colorChannels(action.color) ? action.color : "#FFFFFF");
  const actionText = readable(actionGuess, [actionBg]) ? actionGuess : readable("#FFFFFF", [actionBg]) ? "#FFFFFF" : "#000000";
  const accentGuess = color(["accentText", "accent-text", "color-accent-text"], accent);
  const accentText = readable(accentGuess, [paper, surface]) ? accentGuess : ink;

  const rhythm = record(values.surfaceRhythm);
  const rhythmColor = (key: keyof SurfaceRhythm, fallback: string) =>
    typeof rhythm[key] === "string" && colorChannels(rhythm[key]) ? rhythm[key] : fallback;
  const hasRhythm = Boolean(band.background && luminance(stage.background ?? paper) < .25 && luminance(band.background) >= .25)
    || typeof rhythm.band === "string";
  const surfaceRhythm = hasRhythm ? {
    stage: rhythmColor("stage", stage.background ?? paper), stageInk: rhythmColor("stageInk", stage.color ?? ink),
    stageCard: rhythmColor("stageCard", chapter.background ?? surface),
    band: rhythmColor("band", band.background ?? "#F5F5F7"), bandInk: rhythmColor("bandInk", band.color ?? "#1D1D1F"),
    bandCard: rhythmColor("bandCard", bandCard.background ?? "#FFFFFF"),
  } : undefined;

  const fontHeading = fontStack(token(["fontHeading", "headingFont", "font-heading", "fontFamily"], fonts.heading), sans);
  const fontBody = fontStack(token(["fontBody", "bodyFont", "font-body"], fonts.body), sans);
  const overview = markdown.split(/^##[ \t]+/m).slice(0, 2).join(" ");
  const cinematic = hasRhythm || /\b(?:cinematic|hardware|object-led|video stage|media stage|product.stage)\b/i.test(overview)
    || /(?:HERO COPY|centered hero)[\s\S]+(?:VIDEO STAGE|media stage)/i.test(markdown);
  const architectural = /\b(?:blueprint|technical grid|architecture studio|arquitectura|reticula tecnica)\b/i.test(normalize(overview));
  const servicePresentation = token(["servicePresentation"]) === "accordion" || /\baccordion\b/i.test(overview) ? "accordion" : "cards";
  const declared = Array.isArray(values.layouts) ? values.layouts.flatMap((layout) => normalizeLayout(layout) ?? []) : [];
  const baseLayout = normalizeLayout(token(["baseLayout", "preferredLayout", "layout"])) ?? declared[0]
    ?? (architectural ? "estudio" : servicePresentation === "accordion" ? "editorial" : cinematic ? "cinematic" : dark ? "nocturno" : /(?:^|, )serif$/.test(fontHeading) ? "editorial" : "bento");
  const section = token(["sectionBg", "section-bg", "color-section-bg"], markdown.split(/\r?\n/).find((line) => /\(section background\)/i.test(line))?.match(colorPattern)?.[0]);
  const sectionBg = section && colorChannels(section) && (luminance(section, paper) < .25) === dark ? section : undefined;
  const textureHint = normalize(token(["texture"], markdown));
  const texture = token(["texture"]) === "none" ? "none"
    : /\b(?:contour|topographic|topografica)\b/.test(textureHint) ? "contour"
    : /\b(?:blueprint|technical grid)\b/.test(textureHint) || token(["texture"]) === "grid" ? "blueprint"
    : /\b(?:reeded|fluted|acanalado)\b/.test(textureHint) ? "reeded"
    : /\b(?:paper grain|grain|grano|paper)\b/.test(textureHint) ? "paper"
    : /\b(?:glass|frosted|esmerilado)\b/.test(textureHint) ? "glass" : "none";

  return {
    slug, title: markdown.match(/^#[ \t]+(.+)$/m)?.[1].trim() || basename(filename, ".md"),
    rules: markdown.replace(block, "").trim(),
    tokens: {
      paper, surface, ink, muted, accent, accentText, actionBg, actionText,
      line: color(["border", "line", "color-border", "color-dark-edge", "color-light-rule"], semantic("line", dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.10)")),
      cardRadius: token(["cardRadius", "radius-card", "radius"], bandCard["border-radius"] ?? readRadius(markdown, "cards") ?? "16px"),
      buttonRadius: token(["buttonRadius", "pillRadius", "radius-pill", "radius-button"], action["border-radius"] ?? readRadius(markdown, "buttons") ?? (/\b(?:pill|rounded-full|capsule)\b/i.test(overview) ? "9999px" : "7px")),
      tracking: token(["tracking", "tracking-heading"], fonts.tracking && /^-?[\d.]+(?:em|px)$/.test(fonts.tracking) ? fonts.tracking : "-0.04em"),
      fontHeading, fontBody, colorScheme: dark ? "dark" : "light", texture, baseLayout, layouts: [...new Set([baseLayout, ...declared])],
      surfaceRhythm, sectionBg, servicePresentation,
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
    : /odont|clinic|estetic|salud|medic|wellness/.test(category) ? ["swift-fintech", "apple-com-design", "nekohealth"]
    : /restaura|gastro|cafe|bistro|hotel|comida|\bbar\b/.test(category) ? ["editorial-gastro", "dark-luxury"]
    : null;
  if (!preferred) return systems;
  const matches = systems.filter(({ slug }) => preferred.includes(slug));
  return matches.length ? matches : systems.filter(({ tokens }) => tokens.baseLayout !== "cinematic");
}


export function designOptions(systems: DesignSystem[]) {
  return systems.flatMap((system) => system.tokens.layouts.map((layout, index) => ({
    value: designOption(system, layout),
    label: index === 0 ? system.title : system.title + " · " + demoLayouts[layout],
  })));
}
