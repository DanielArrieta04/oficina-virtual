import { normalize } from "./catalog";
import { whatsappNumber } from "./contact";

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const typeMap: Record<string, string> = { dentist: "Dentist", restaurant: "Restaurant", car_repair: "AutoRepair", hardware_store: "HardwareStore" };

type ContactFields = {
  source: string; name: string; address: string; phone: string; placeType: string | null;
  latitude: number | null; longitude: number | null; openingPeriods: unknown;
  rating: number | null; reviews: number | null;
};

export function localBusinessSchema(entry: ContactFields) {
  const name = entry.name.trim();
  const address = entry.address.trim();
  if (entry.source !== "google" || !name || !/\bbogota\b/.test(normalize(address))) return null;

  const phone = whatsappNumber(entry.phone);
  const { latitude, longitude, rating, reviews } = entry;
  const periods = Array.isArray(entry.openingPeriods) ? entry.openingPeriods : [];
  const openingHoursSpecification = periods.flatMap((period) => {
    const { day, opens, closes } = period ?? {};
    return Number.isInteger(day) && days[day] && typeof opens === "string" && typeof closes === "string"
      && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(opens) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(closes)
      ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: "https://schema.org/" + days[day], opens, closes }] : [];
  });

  return {
    "@context": "https://schema.org",
    "@type": (entry.placeType && Object.hasOwn(typeMap, entry.placeType) ? typeMap[entry.placeType] : "LocalBusiness"),
    name,
    address: { "@type": "PostalAddress", streetAddress: address, addressLocality: "Bogotá", addressCountry: "CO" },
    telephone: phone ? "+" + phone : undefined,
    geo: latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
      ? { "@type": "GeoCoordinates", latitude, longitude } : undefined,
    openingHoursSpecification: openingHoursSpecification.length ? openingHoursSpecification : undefined,
    aggregateRating: rating !== null && rating >= 1 && rating <= 5 && reviews !== null && Number.isInteger(reviews) && reviews > 0
      ? { "@type": "AggregateRating", ratingValue: rating, reviewCount: reviews } : undefined,
  };
}
