import { commercialDiagnosis } from "./growth";
import { priority } from "./contact";
import { normalize, proposedServices, samples } from "./catalog";

import type { Search } from "./query";

export type Lead = {
  slug: string; name: string; zone: string; sector: string; address: string;
  phone: string; website: string | null; rating: number | null; reviews: number | null;
  source: string; mapsUrl: string | null; diagnosis: string; services: string[]; diagnosticoComercial?: string;
  hours?: string[]; latitude?: number; longitude?: number; placeType?: string; openingPeriods?: OpeningPeriod[];
};

type Place = {
  id: string; displayName?: { text: string }; formattedAddress?: string;
  internationalPhoneNumber?: string; nationalPhoneNumber?: string; websiteUri?: string;
  rating?: number; userRatingCount?: number; googleMapsUri?: string; types?: string[]; primaryType?: string;
  location?: { latitude?: number; longitude?: number };
  regularOpeningHours?: { weekdayDescriptions?: string[]; periods?: { open: PlaceTime; close?: PlaceTime }[] };
  businessStatus?: string;
};

type PlaceTime = { day: number; hour: number; minute: number };
type OpeningPeriod = { day: number; opens: string; closes: string };

function verifiedDetails(place: Place) {
  const format = ({ hour, minute }: PlaceTime) => String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
  const valid = (point: PlaceTime | undefined): point is PlaceTime => Boolean(point
    && Number.isInteger(point.day) && point.day >= 0 && point.day <= 6
    && Number.isInteger(point.hour) && point.hour >= 0 && point.hour <= 23
    && Number.isInteger(point.minute) && point.minute >= 0 && point.minute <= 59);
  const periods = place.regularOpeningHours?.periods?.flatMap(({ open, close }) => {
    if (!valid(open)) return [];
    if (!close && open.day === 0 && open.hour === 0 && open.minute === 0) {
      return Array.from({ length: 7 }, (_, day) => ({ day, opens: "00:00", closes: "23:59" }));
    }
    if (!valid(close) || (close.day !== open.day && close.day !== (open.day + 1) % 7)) return [];
    return [{ day: open.day, opens: format(open), closes: format(close) }];
  });
  const latitude = place.location?.latitude;
  const longitude = place.location?.longitude;
  const coordinates = typeof latitude === "number" && typeof longitude === "number"
    && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  return {
    hours: place.regularOpeningHours?.weekdayDescriptions,
    latitude: coordinates ? latitude : undefined,
    longitude: coordinates ? longitude : undefined,
    placeType: place.primaryType,
    openingPeriods: periods?.length ? periods : undefined,
  };
}

export const simulated = () => !process.env.GOOGLE_PLACES_API_KEY?.trim();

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
      "Content-Type": "application/json", "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!.trim(),
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.types,places.googleMapsUri,places.businessStatus,places.regularOpeningHours,places.location,places.primaryType",
    },
    body: JSON.stringify({
      textQuery: sector + " en " + zone + ", Bogotá, Colombia",
      languageCode: "es", regionCode: "CO", pageSize: 12,
      locationRestriction: { rectangle: { low: { latitude: 4.47, longitude: -74.24 }, high: { latitude: 4.84, longitude: -73.98 } } },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await response.json().catch(() => null) as { places?: Place[]; error?: { message?: string } } | null;
  if (!response.ok) {
    const message = payload?.error?.message;
    const key = process.env.GOOGLE_PLACES_API_KEY!.trim();
    throw new Error(message?.replaceAll(key, "[clave oculta]") ?? "Google Places respondió con HTTP " + response.status + ".");
  }
  const places = payload?.places ?? [];
  return places.filter((place) => place.id && place.displayName?.text && place.formattedAddress
    && /\bbogota\b/.test(normalize(place.formattedAddress)) && !place.businessStatus?.startsWith("CLOSED") && (!withoutWebsite || !place.websiteUri))
    .map((place) => {
      const lead: Lead = {
        slug: place.id, name: place.displayName!.text, zone, sector, address: place.formattedAddress!,
        phone: place.internationalPhoneNumber ?? place.nationalPhoneNumber ?? "", website: place.websiteUri ?? null,
        rating: place.rating ?? null, reviews: place.userRatingCount ?? null, source: "google",
        mapsUrl: place.googleMapsUri ?? null,
        diagnosis: opportunity[priority(place.websiteUri ?? null)],
        services: proposedServices(sector, place.types),
        ...verifiedDetails(place),
      };
      return { ...lead, diagnosticoComercial: commercialDiagnosis(lead) };
    }).sort((a, b) => rank(a.website) - rank(b.website));
}

const opportunity = {
  alta: "La ficha no enlaza un sitio. Una landing puede reunir servicios, ubicación y contacto.",
  media: "La ficha enlaza una red, un chat o un agregador. Una página propia puede reunir la información y mantener ese canal de contacto.",
  baja: "La ficha ya enlaza un dominio propio. Conviene comparar su información y su ruta de contacto antes de ofrecer un rediseño.",
};

export function rank(website: string | null) {
  return ["alta", "media", "baja"].indexOf(priority(website));
}

export async function placeSeoDetails(slug: string) {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) return undefined;
  try {
    const response = await fetch("https://places.googleapis.com/v1/places/" + encodeURIComponent(slug) + "?languageCode=es", {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "regularOpeningHours,location,primaryType" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return undefined;
    const place = await response.json() as Place;
    return verifiedDetails(place);
  } catch {
    return undefined;
  }
}
