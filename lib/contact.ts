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

export function whatsappUrl(phone: string, website: string | null, name: string) {
  const official = httpsUrl(website);
  const listedNumber = official?.hostname === "wa.me" ? official.pathname.replace(/^\/|\/$/g, "") : "";
  const digits = phone.replace(/\D/g, "");
  const mobile = /^(57)?3\d{9}$/.test(digits) ? (digits.length === 10 ? "57" + digits : digits) : "";
  const number = /^57(?:3\d{9}|60[1-8]\d{7})$/.test(listedNumber) ? listedNumber : mobile;
  return number ? "https://wa.me/" + number + "?text=" + encodeURIComponent("Hola, equipo de " + name + ". Quisiera consultar sus servicios.") : null;
}

export function mapsLink(value: string | null) {
  const url = httpsUrl(value);
  if (!url) return null;
  if (url.hostname === "maps.app.goo.gl" && url.pathname.length > 1) return url.href;
  return ["www.google.com", "maps.google.com", "www.google.com.co", "maps.google.com.co"].includes(url.hostname)
    && (url.pathname.startsWith("/maps") || url.searchParams.has("cid") || url.searchParams.has("q")) ? url.href : null;
}
