const socialHosts = ["instagram.com", "facebook.com", "linktr.ee", "wa.me"];

export function httpsUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function priority(website: string | null): "alta" | "media" | "baja" {
  if (!website?.trim()) return "alta";
  let host: string;
  try { host = new URL(website).hostname.toLowerCase().replace(/\.$/, ""); }
  catch { return "baja"; }
  return socialHosts.some((domain) => host === domain || host.endsWith("." + domain)) ? "media" : "baja";
}

export function whatsappNumber(value: string) {
  const input = value.trim();
  const url = httpsUrl(input);
  if (url && url.hostname !== "wa.me") return null;
  const raw = url ? url.pathname.replace(/^\/|\/$/g, "") : input;
  if (!/^\+?[\d(). -]+$/.test(raw)) return null;
  const digits = raw.replace(/\D/g, "");
  const number = digits.length === 10 ? "57" + digits : digits;
  return /^57(?:3\d{9}|60[1-8]\d{7})$/.test(number) ? number : null;
}

export function whatsappUrl(phone: string, website: string | null, name: string, override?: string | null) {
  const official = httpsUrl(website);
  const listedNumber = official?.hostname === "wa.me" ? whatsappNumber(official.href) : null;
  const mobile = whatsappNumber(phone);
  const number = (override && whatsappNumber(override)) || listedNumber || (mobile?.startsWith("573") ? mobile : null);
  return number ? "https://wa.me/" + number + "?text=" + encodeURIComponent("Hola, equipo de " + name + ". Quisiera consultar sus servicios.") : null;
}

export function canEditContact(entry: { stage: string; source: string; mapsUrl: string | null; phone: string; website: string | null; name: string; whatsappOverride?: string | null; verdict?: string | null }) {
  return entry.stage === "kratos" && entry.source === "google" && (
    !mapsLink(entry.mapsUrl) || !whatsappUrl(entry.phone, entry.website, entry.name, entry.whatsappOverride)
    || /confirma.*(?:enlaces|whatsapp)/i.test(entry.verdict ?? "")
    || Boolean(entry.whatsappOverride && /repite la auditoría/i.test(entry.verdict ?? ""))
  );
}


export function mapsLink(value: string | null) {
  const url = httpsUrl(value);
  if (!url) return null;
  if (url.hostname === "maps.app.goo.gl" && url.pathname.length > 1) return url.href;
  if (url.hostname === "goo.gl" && url.pathname.startsWith("/maps/")) return url.href;
  return ["google.com", "www.google.com", "maps.google.com", "google.com.co", "www.google.com.co", "maps.google.com.co"].includes(url.hostname)
    && (url.pathname.startsWith("/maps") || url.searchParams.has("cid") || url.searchParams.has("q")) ? url.href : null;
}
