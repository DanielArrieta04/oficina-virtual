import { getPublicDemoUrl } from "./public-demo-url";
import { isDemoCopy } from "./demo-copy";
import { priority, httpsUrl, whatsappUrl } from "./contact";
import { demoTheme, demoCategory } from "./demo-copy";
import { normalize } from "./catalog";

export const commercialStatuses = { listo: "Listo", enviado: "Enviado", respondio: "Respondió", cerrado: "Cerrado" } as const;
export type CommercialStatus = keyof typeof commercialStatuses;

export function isCommercialStatus(value: unknown): value is CommercialStatus {
  return typeof value === "string" && Object.hasOwn(commercialStatuses, value);
}

type Business = {
  name: string; address: string; zone: string; sector: string; source: string;
  rating: number | null; reviews: number | null; phone: string; website: string | null; whatsappOverride?: string | null;
};

export function conversionIntent(sector: string) {
  switch (demoTheme(sector)) {
    case "food": return "consultar disponibilidad para una reserva";
    case "health": return "agendar una cita y contarles el motivo de mi consulta";
    case "architecture": return "cotizar un proyecto y compartir su alcance";
    default: return "consultar disponibilidad y explicarles qué necesito";
  }
}

export function businessWhatsapp(entry: Pick<Business, "phone" | "website" | "name" | "sector" | "whatsappOverride">) {
  const link = whatsappUrl(entry.phone, entry.website, entry.name, entry.whatsappOverride);
  if (!link) return null;
  const url = new URL(link);
  url.searchParams.set("text", "Hola, equipo de " + entry.name + ". Quisiera " + conversionIntent(entry.sector) + ".");
  return url.href;
}

function reputation(entry: Business) {
  return entry.source === "google" && entry.rating !== null && entry.rating >= 1 && entry.rating <= 5 && (entry.reviews ?? 0) > 0
    ? new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(entry.rating) + " de 5 con " + entry.reviews + " reseñas en Google Maps"
    : null;
}

export function commercialDiagnosis(entry: Business) {
  if (entry.source !== "google") return "Ficha de muestra para probar el flujo de captación.";
  const proof = reputation(entry);
  const level = priority(entry.website);
  const site = level === "alta" ? "La ficha de Google Maps no enlaza a un sitio."
    : level === "media" ? "La ficha dirige a un canal social o a un chat en vez de una página de servicios."
    : "La ficha ya enlaza su sitio.";
  const connected = Boolean(entry.whatsappOverride || httpsUrl(entry.website)?.hostname === "wa.me");
  const demand = conversionIntent(entry.sector).replace("contarles", "contar").replace("explicarles qué necesito", "explicar su necesidad").replace("mi consulta", "la consulta");
  const opportunity = connected ? "Puede aprovechar ese canal para recibir consultas con más contexto."
    : level === "baja" ? "Conviene comprobar cuántos pasos hay desde la ficha hasta el contacto."
    : "Quien quiera " + demand + " no tiene un acceso a WhatsApp identificado en los datos de la ficha.";
  return (proof ? "Tiene " + proof + ". " : "") + site + " " + opportunity;
}

export function demoLinkFor(entry: { slug: string; demoCopy?: unknown }) {
  const style = isDemoCopy(entry.demoCopy) ? entry.demoCopy.designSystem || entry.demoCopy.layout : undefined;
  return getPublicDemoUrl(entry.slug, style);
}

export function salesPitch(entry: Business & { slug: string; demoCopy?: unknown }) {
  const url = demoLinkFor(entry);
  const zone = entry.zone.trim() || "Bogotá";
  const location = /\bbogota\b/.test(normalize(zone)) ? zone : zone + ", Bogotá";
  const proof = reputation(entry);
  const qualification = demoTheme(entry.sector) === "food" ? "fecha, hora y número de personas"
    : demoTheme(entry.sector) === "health" ? "fecha preferida y motivo de la cita" : "necesidad, fecha y detalles de la solicitud";
  const opening = proof
    ? "Vi que tienen " + proof + "."
    : "Encontré su negocio al buscar " + demoCategory(entry.sector).toLowerCase() + " en " + location + ".";
  const gap = priority(entry.website) === "alta"
    ? "Su ficha no enlaza a un sitio para orientar esas consultas."
    : "Hay una oportunidad de acortar el camino entre la ficha y el contacto.";
  return "Hola, equipo de " + entry.name + ". Soy Daniel, de HQ Bogotá. " + opening + " " + gap +
    " Esta demo está pensada para enlazarla desde Google Maps y recibir consultas por WhatsApp con " + qualification +
    " desde el primer mensaje: " + url + " ¿Les gustaría revisarla juntos?";
}
