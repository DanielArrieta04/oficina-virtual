import { body, failure } from "@/lib/http";
import { searchPlaces, simulated } from "@/lib/places";

export async function POST(request: Request) {
  const { sector, zone, withoutWebsite } = await body(request);
  if (typeof sector !== "string" || !sector.trim() || sector.length > 120 ||
      typeof zone !== "string" || !zone.trim() || zone.length > 100) {
    return failure("Indica un sector y un barrio o localidad de Bogotá.");
  }
  try {
    return Response.json({ mode: simulated() ? "simulated" : "google", prospects: await searchPlaces({ sector: sector.trim(), zone: zone.trim(), withoutWebsite: withoutWebsite === true }) });
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Falló la búsqueda.", 502);
  }
}
