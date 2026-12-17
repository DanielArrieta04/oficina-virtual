import { ArrowDownRight, ArrowUpRight, MapPin, Star } from "lucide-react";
import { notFound } from "next/navigation";
import { normalize } from "@/lib/catalog";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Demo({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = await db.prospect.findUnique({ where: { slug } });
  if (!entry) notFound();
  const example = entry.source === "sample";
  const sector = normalize(entry.sector);
  const palette = /gastro|restaura|cafeter/.test(sector) ? "food" : /construc|arquitect/.test(sector) ? "architecture" : "practice";
  const services = Array.isArray(entry.services) ? entry.services.filter((service): service is string => typeof service === "string") : [];
  const digits = entry.phone.replace(/\D/g, "");
  const mobile = /^(57)?3\d{9}$/.test(digits) ? (digits.length === 10 ? "57" + digits : digits) : null;
  const whatsapp = !example && mobile ? "https://wa.me/" + mobile + "?text=" + encodeURIComponent("Hola, quisiera consultar los servicios de " + entry.name + ".") : null;

  return <main className={"demo " + palette}>
    <div className="demo-wrap">
      <header className="demo-header"><strong>{entry.name}</strong><a href="#ubicacion"><MapPin /> {entry.zone}, Bogotá</a></header>
      <section className="demo-hero">
        <div className="demo-copy">
          <p className="kicker">{example ? "Propuesta ficticia" : "Propuesta de sitio"} · {entry.sector}</p>
          <h1>{entry.name}</h1>
          <p>{entry.sector} en {entry.zone}, Bogotá.</p>
          {whatsapp ? <a className="demo-cta" href={whatsapp} target="_blank" rel="noreferrer">Consultar por WhatsApp <ArrowUpRight /></a> : <a className="demo-cta" href="#ubicacion">Ver ubicación <ArrowDownRight /></a>}
        </div>
        <div className="demo-detail"><span>{entry.zone}</span><MapPin /><p>{entry.address}</p></div>
      </section>
      <section className="demo-section"><div><p className="kicker">{example ? "Ejemplo editorial" : "Pendiente de confirmar con el negocio"}</p><h2>Servicios propuestos</h2></div><ul>{services.map((service) => <li key={service}>{service}<ArrowUpRight /></li>)}</ul></section>
      <section id="ubicacion" className="demo-section"><div><h2>Ubicación</h2><p>{entry.address} · Bogotá</p></div><div>
        {entry.rating !== null && <p className="demo-rating"><Star /> {entry.rating.toFixed(1)} · {entry.reviews ?? 0} {example ? "reseñas simuladas" : "reseñas en Google Maps"}</p>}
        {entry.mapsUrl && <a href={entry.mapsUrl} target="_blank" rel="noreferrer">Ver ficha en Google Maps <ArrowUpRight /></a>}
      </div></section>
      <footer>{example ? "Datos de ejemplo para evaluar el diseño." : "Propuesta de diseño para revisión."}</footer>
    </div>
  </main>;
}
