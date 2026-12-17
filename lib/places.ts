import { normalize, proposedServices, samples } from "./catalog";

export type Search = { sector: string; zone: string; withoutWebsite: boolean };
export type Lead = {
  slug: string; name: string; zone: string; sector: string; address: string;
  phone: string; website: string | null; rating: number | null; reviews: number | null;
  source: string; mapsUrl: string | null; diagnosis: string; services: string[];
};

type Place = {
  id: string; displayName?: { text: string }; formattedAddress?: string;
  internationalPhoneNumber?: string; nationalPhoneNumber?: string; websiteUri?: string;
  rating?: number; userRatingCount?: number; googleMapsUri?: string; businessStatus?: string;
};

export const simulated = () => !process.env.GOOGLE_PLACES_API_KEY?.trim();

export function parseOrder(order: string): Search {
  const withoutWebsite = /\bsin (?:p[aá]gina(?: web)?|sitio(?: web)?|web)\b/i.test(order);
  const clean = order.replace(/[.!?]+$/, "").replace(/\bsin (?:p[aá]gina(?: web)?|sitio(?: web)?|web)\b/gi, "").trim();
  const parts = clean.split(/\s+en\s+/i);
  const zone = parts.length > 1 ? parts.pop()!.replace(/,?\s+Bogot[aá]$/i, "").trim() : "Bogotá";
  const sector = parts.join(" en ").replace(/^(?:buscar|busca|encuentra|encontrar|rastrear|rastrea|prospectar)\s+/i, "").trim();
  return { sector, zone, withoutWebsite };
}

export async function searchPlaces({ sector, zone, withoutWebsite }: Search): Promise<Lead[]> {
  if (simulated()) {
    const query = normalize(sector);
    const index = /odont|dental/.test(query) ? 0 : /restaura|gastro|cafeter/.test(query) ? 1 : /construc|arquitect/.test(query) ? 2 : -1;
    const example = samples[index];
    const name = example ? example.name + " · " + zone : sector.charAt(0).toUpperCase() + sector.slice(1) + " Altavista";
    return [{
      slug: "sim-" + normalize(sector + "-" + zone).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 150),
      name, sector, zone, address: example && normalize(example.zone) === normalize(zone) ? example.address : zone + ", Bogotá",
      phone: "", website: null, rating: example?.rating ?? 4.6, reviews: example?.reviews ?? 36,
      mapsUrl: null, source: "sample", services: proposedServices(sector),
      diagnosis: "Una página con servicios y una vía de contacto centralizaría la información de la ficha simulada.",
    }];
  }

  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json", "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.googleMapsUri,places.businessStatus",
    },
    body: JSON.stringify({
      textQuery: sector + " en " + zone + ", Bogotá, Colombia",
      languageCode: "es", regionCode: "CO", pageSize: 12,
      locationRestriction: { rectangle: { low: { latitude: 4.47, longitude: -74.24 }, high: { latitude: 4.84, longitude: -73.98 } } },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("Google Places respondió con HTTP " + response.status + ".");
  const { places = [] } = await response.json() as { places?: Place[] };
  return places.filter((place) => place.id && place.displayName?.text && place.formattedAddress
    && !place.businessStatus?.startsWith("CLOSED") && (!withoutWebsite || !place.websiteUri))
    .map((place) => ({
      slug: place.id, name: place.displayName!.text, zone, sector, address: place.formattedAddress!,
      phone: place.internationalPhoneNumber ?? place.nationalPhoneNumber ?? "", website: place.websiteUri ?? null,
      rating: place.rating ?? null, reviews: place.userRatingCount ?? null, source: "google",
      mapsUrl: place.googleMapsUri ?? null,
      diagnosis: place.websiteUri ? "Revisar si el sitio actual ofrece una ruta clara desde los servicios hasta el contacto." : "La ficha de Google no enlaza un sitio. Una landing puede reunir ubicación, servicios y contacto.",
      services: proposedServices(sector),
    }));
}
