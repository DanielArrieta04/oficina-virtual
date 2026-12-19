import type { Viewport } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUpRight, CalendarDays, Clock, Compass, Route, DraftingCompass, Layers, MapPin, MessageCircle, Phone, Star, Stethoscope, Utensils } from "lucide-react";
import { notFound } from "next/navigation";
import { isPublicDeployment } from "@/lib/public-deployment";
import { mapsLink } from "@/lib/contact";
import { businessWhatsapp } from "@/lib/growth";
import { localBusinessSchema } from "@/lib/local-seo";
import { DemoView, TrackedLink } from "./demo-analytics";
import { db } from "@/lib/db";
import { demoCategory, shortDemoAddress, demoTheme, demoThemes, editorialCopy, genericDemoCopy, isDemoCopy } from "@/lib/demo-copy";
import { recommendLayout } from "@/lib/demo-layout";
import { normalize } from "@/lib/catalog";
import { designFontStylesheet, designOptions, listDesignSystems, pickDesignSystem } from "@/lib/design-systems";
import { HoverImageReveal, MagneticButton, OdometerMetric, SplitTextReveal, StickyGlassNavbar } from "./venue-motion";
import { LayoutPicker } from "./layout-picker";
import { Reservation } from "./reservation";
import "./venue.css";

export const viewport: Viewport = { viewportFit: "cover" };
export const dynamic = "force-dynamic";

export default async function Demo({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ estilo?: string | string[]; editar?: string | string[] }>;
}) {
  const [{ slug }, { estilo, editar }] = await Promise.all([params, searchParams]);
  const entry = await db.prospect.findUnique({ where: { slug } });
  if (!entry || (entry.source !== "sample" && entry.stage === "arthur")) notFound();

  const sample = entry.source === "sample";
  const sector = demoTheme(entry.sector);
  const theme = demoThemes[sector];
  const copy = isDemoCopy(entry.demoCopy) && !genericDemoCopy(entry.demoCopy) ? entry.demoCopy : editorialCopy(entry);
  const systems = await listDesignSystems();
  const { system, layout, selected } = pickDesignSystem(
    systems, copy.layout ?? recommendLayout(entry.sector, entry.name),
    typeof estilo === "string" ? estilo : undefined, copy.designSystem,
  );
  const { tokens } = system;
  const rhythm = tokens.surfaceRhythm;
  const stylesheet = designFontStylesheet(tokens);
  const designStyle = {
    "--ds-bg": tokens.paper, "--ds-surface": tokens.surface, "--ds-text": tokens.ink, "--ds-muted": tokens.muted,
    "--ds-accent": tokens.accent, "--ds-accent-text": tokens.accentText, "--ds-border": tokens.line, "--ds-section-bg": tokens.sectionBg,
    "--ds-radius-card": tokens.cardRadius, "--ds-radius-btn": tokens.buttonRadius,
    "--ds-font-heading": tokens.fontHeading, "--ds-font-body": tokens.fontBody,
    "--ds-action-bg": tokens.actionBg, "--ds-action-text": tokens.actionText, "--venue-tracking": tokens.tracking,
    "--stage-bg": rhythm?.stage, "--stage-ink": rhythm?.stageInk, "--stage-card": rhythm?.stageCard,
    "--band-bg": rhythm?.band, "--band-ink": rhythm?.bandInk, "--band-card": rhythm?.bandCard,
    colorScheme: tokens.colorScheme,
  } as CSSProperties;
  const inspection = [
    ["Layout base", tokens.baseLayout], ["Layout activo", layout], ["Polaridad", tokens.colorScheme],
    ["Fondo", tokens.paper], ["Superficie", tokens.surface], ["Texto", tokens.ink], ["Secundario", tokens.muted],
    ["Acento", tokens.accent], ["Texto de acento", tokens.accentText], ["Borde", tokens.line],
    ["Botón", tokens.actionBg], ["Texto del botón", tokens.actionText],
    ["Radio de tarjeta", tokens.cardRadius], ["Radio de botón", tokens.buttonRadius],
    ["Titulares", tokens.fontHeading], ["Cuerpo", tokens.fontBody], ["Textura", tokens.texture],
    ["Servicios", tokens.servicePresentation], ...(tokens.sectionBg ? [["Banda de servicios", tokens.sectionBg]] : []),
  ];
  const dining = sector === "food";
  const barber = /barber/.test(normalize(entry.sector + " " + entry.name));
  const photo = barber ? { id: "photo-1572663459735-75425e957ab9", alt: "Interior de una barbería con sillones de cuero" }
    : dining && layout === "nocturno" ? { id: "photo-1514933651103-005eec06c04b", alt: "Bar con iluminación nocturna" }
    : { id: theme.photo, alt: theme.alt };
  const whatsapp = sample ? null : businessWhatsapp(entry);
  const structuredData = localBusinessSchema(entry);
  const map = mapsLink(entry.mapsUrl);
  const directions = !sample && entry.address ? "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(entry.name + ", " + entry.address) + (entry.source === "google" ? "&destination_place_id=" + encodeURIComponent(entry.slug) : "") : null;
  const hours = Array.isArray(entry.hours) ? entry.hours.filter((hour): hour is string => typeof hour === "string") : [];
  const phone = sample ? "" : entry.phone.replace(/[^+\d]/g, "");
  const score = sample ? null : entry.rating;
  const reviewLabel = entry.reviews == null ? "Google Maps" : <><OdometerMetric value={entry.reviews} /> reseñas en Google Maps</>;
  const sectorIcon = { food: Utensils, health: Stethoscope, architecture: DraftingCompass, studio: Layers }[sector];
  const icons = [sectorIcon, CalendarDays, Compass, Layers];
  const neighborhood = entry.zone.split(",")[0].replace(/\s+Bogot[aá](?:\s+D\.?\s*C\.?)?$/i, "").trim();
  const district = /^bogota(?:\s+d\.?\s*c\.?)?$/.test(normalize(neighborhood)) ? "" : neighborhood;
  const area = district ? district + ", Bogotá" : "Bogotá";
  const street = shortDemoAddress(entry.address);
  const summaryLocation = [district, normalize(street) !== "bogota" && normalize(street) !== normalize(district) ? street : ""].filter(Boolean).join(" · ");

  const navigation = <StickyGlassNavbar>
    <a className="venue-wordmark" href="#inicio">{entry.name}</a>
    <nav aria-label="Secciones">
      <a href="#servicios">{dining ? "Carta y reservas" : "Servicios"}</a>
      {score !== null && <a href="#resenas">Reseñas</a>}
      <a href="#ubicacion">Ubicación</a>
    </nav>
    {whatsapp && <TrackedLink slug={slug} event="whatsapp" className="venue-button" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</TrackedLink>}
  </StickyGlassNavbar>;
  const image = <figure className="venue-photo">
    <Image src={"https://images.unsplash.com/" + photo.id + "?auto=format&fit=crop&w=1920&q=85"} alt={photo.alt}
      fill preload unoptimized sizes={layout === "editorial" || layout === "estudio" || layout === "cinematic" ? "100vw" : "(max-width: 800px) 100vw, 55vw"} />
  </figure>;
  const action = <MagneticButton href="#ubicacion">{whatsapp ? theme.action : "Ver ubicación"} <ArrowUpRight /></MagneticButton>;
  const title = <div className="venue-headline">
    <p className="venue-eyebrow">{area}</p><SplitTextReveal text={copy.headline} /><p className="venue-intro">{copy.introduction}</p>
  </div>;
  const rating = score !== null && <a className="venue-score" href="#resenas"><Star /><strong><OdometerMetric value={score} decimals={1} /></strong><span>{reviewLabel}</span></a>;
  const previewPhotos = copy.services.map(({ title: label }, index) => {
    const words = normalize(label);
    const detail = dining && /carta|plato|sabor|cocina|menu|comida/.test(words)
      ? "photo-1731903580537-55cb764b0193"
      : dining && /grupo|encuentro|mesa|celebr/.test(words) && index > 0
        ? "photo-1666632980177-6e1f0c0ec6a0"
        : sector === "architecture" && index % 2 === 1 ? demoThemes.studio.photo
        : photo.id;
    return "https://images.unsplash.com/" + detail + "?auto=format&fit=crop&w=544&h=372&q=72";
  });
  const services = <section className="venue-services" id="servicios">
    <h2>{dining ? "Carta y reservas" : theme.label}</h2>
    <HoverImageReveal photos={previewPhotos}>{copy.services.map((service, index) => {
      const Icon = icons[index];
      if (tokens.servicePresentation === "accordion") return <details key={index} name="venue-services" className="venue-service venue-service-accordion" data-service-photo={index}>
        <summary><Icon aria-hidden="true" /><span>{service.title}</span><ArrowDown aria-hidden="true" /></summary>
        <p>{service.description}</p>
      </details>;
      return <article key={index} className="venue-service" data-service-photo={index}>
        {(layout === "bento" || layout === "swift") && <Icon aria-hidden="true" />}{layout === "swift" && index === 0 && <p className="swift-service-tag">{demoCategory(entry.sector)}</p>}<h3>{service.title}</h3><p>{service.description}</p>
      </article>;
    })}</HoverImageReveal>
  </section>;
  const reviews = score !== null && <section id="resenas" className="venue-reviews">
    <div className="venue-rating"><Star /><strong><OdometerMetric value={score} decimals={1} /></strong><span>{reviewLabel}</span></div>
    <div><h2>Reseñas</h2><p>{copy.trust}</p>
      {map && <a className="venue-text-link" href={map} target="_blank" rel="noreferrer">Ver en Google Maps <ArrowUpRight /></a>}
    </div>
  </section>;
  const visit = <div className="venue-visit">
    <div><MapPin /><div><h3>Dirección</h3><address>{entry.address}</address>
      {directions && <TrackedLink slug={slug} event="maps" className="venue-text-link" href={directions} target="_blank" rel="noreferrer">Cómo llegar <ArrowUpRight /></TrackedLink>}
    </div></div>
    {hours.length > 0 && <div><Clock /><details className="venue-hours"><summary>Horarios <ArrowDown aria-hidden="true" /></summary><ul>{hours.map((hour) => <li key={hour}>{hour}</li>)}</ul></details></div>}
    {phone && <div><Phone /><div><h3>Teléfono</h3><a href={"tel:" + phone}>{entry.phone}</a></div></div>}
  </div>;
  const form = whatsapp && <div className="venue-booking"><h3>{theme.formTitle}</h3><Reservation slug={slug} sector={entry.sector} whatsapp={whatsapp} name={entry.name} dining={dining} instant={layout === "swift"} /></div>;
  const contact = <section className="venue-contact" id="ubicacion"><h2>Ubicación y contacto</h2><div className="venue-contact-grid">{visit}{form}</div></section>;

  return <main id="inicio" className={"venue venue-" + sector + " layout-" + layout} data-layout={layout} data-design-system={system.slug} data-texture={tokens.texture} data-ds-scheme={tokens.colorScheme} data-service-layout={tokens.servicePresentation} style={designStyle}>
    {stylesheet && <link rel="stylesheet" href={stylesheet} precedence="default" />}
    {editar !== "1" && <DemoView slug={slug} />}
    {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}
    {!isPublicDeployment() && (editar === "1" || estilo === undefined) && <LayoutPicker slug={slug} selected={selected} options={designOptions(systems)} inspection={editar === "1" ? inspection : undefined} publicOrigin={process.env.DEMO_PUBLIC_ORIGIN || undefined} />}
    {navigation}
    {layout === "editorial" && <>

      <section className="immersive-hero">{image}<div className="immersive-copy">{title}{rating}<div className="venue-actions">{action}<a href="#servicios" className="venue-text-link">Explorar <ArrowDown /></a></div></div></section>
      <div className="venue-shell">{services}{reviews}{contact}</div>
    </>}
    {layout === "bento" && <div className="venue-shell">

      <section className="bento-hero">
        <div className="bento-intro">{title}{action}</div>{image}
        {rating && <div className="bento-rating-cell">{rating}</div>}
        {whatsapp && <TrackedLink slug={slug} event="whatsapp" className="bento-contact-cell" href={whatsapp} target="_blank" rel="noreferrer"><CalendarDays /> Agendar por WhatsApp <ArrowUpRight /></TrackedLink>}
      </section>
      {services}{contact}{reviews}
    </div>}
    {layout === "estudio" && <>
      <div className="venue-shell"><section className="studio-header">{title}<div className="studio-index"><p>{demoCategory(entry.sector)}</p><p>{area}</p>{action}</div></section></div>
      <div className="studio-bleed">{image}</div>
      <div className="venue-shell"><div className="studio-grid"><section id="ubicacion" className="studio-facts"><h2>Ficha de contacto</h2>{visit}{form}</section>{services}</div>{reviews}</div>
    </>}
    {layout === "nocturno" && <div className="venue-shell">

      <section className="night-hero">{image}<div className="night-copy">{title}{rating}{action}</div></section>
      <div className="night-flow"><section id="ubicacion" className="night-booking"><h2>{whatsapp ? (dining ? "Reservar" : "Agendar") : "Visítanos"}</h2>{form}{visit}</section><div>{services}{reviews}</div></div>
    </div>}
    {layout === "swift" && <div className="venue-shell swift-shell">

      <section className="swift-summary" aria-label="Resumen">
        <a href="#ubicacion"><MapPin /><span><small>Ubicación</small><strong>{summaryLocation || "Ver ubicación"}</strong></span></a>
        {score !== null && <a href="#resenas"><Star /><span><small>Google Maps</small><strong><OdometerMetric value={score} decimals={1} /> {entry.reviews !== null && <span>· <OdometerMetric value={entry.reviews} /> reseñas</span>}</strong></span></a>}
        <TrackedLink slug={slug} event={whatsapp ? "whatsapp" : undefined} href={whatsapp || "#ubicacion"} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noreferrer" : undefined}><CalendarDays /><span><small>Disponibilidad</small><strong>{whatsapp ? "Consultar por WhatsApp" : "Ver contacto"}</strong></span></TrackedLink>
      </section>
      <section className="swift-hero"><div>{title}{action}</div>{image}</section>
      {services}{contact}{reviews}
    </div>}
    {layout === "cinematic" && <>
      <div className="cinematic-stage">
        <section className="cinematic-hero venue-shell">
          {title}
          <div className="cinematic-actions">{action}<a href="#servicios" className="venue-text-link">Ver servicios <ArrowDown /></a></div>
          {image}
        </section>
        {score !== null && <div className="cinematic-proof"><div className="venue-shell cinematic-metrics">
          <a className="cinematic-tile" href="#resenas"><small>Calificación en Google Maps</small><strong><OdometerMetric value={score} decimals={1} /> <Star aria-hidden="true" /></strong></a>
          {entry.reviews !== null && <a className="cinematic-tile" href="#resenas"><small>Reseñas publicadas</small><strong><OdometerMetric value={entry.reviews} /></strong></a>}
        </div></div>}
      </div>
      <div className="cinematic-conversion">
        <div className="venue-shell">
          {services}
          {score !== null && <section className="venue-reviews cinematic-trust" id="resenas">
            <div><h2>Opiniones en Google Maps</h2><p>{copy.trust}</p>
              {map && <a className="venue-text-link" href={map} target="_blank" rel="noreferrer">Leer reseñas <ArrowUpRight /></a>}
            </div>
          </section>}
          {contact}
        </div>
      </div>
    </>}
    <nav className="venue-thumb-bar" aria-label="Acciones rápidas">
      <TrackedLink slug={slug} event={directions ? "maps" : undefined} className="venue-thumb-map" href={directions || "#ubicacion"} target={directions ? "_blank" : undefined} rel={directions ? "noreferrer" : undefined}><Route /> {directions ? "Cómo llegar" : "Ubicación"}</TrackedLink>
      <TrackedLink slug={slug} event={whatsapp ? "whatsapp" : undefined} className="venue-button" href={whatsapp || "#ubicacion"} target={whatsapp ? "_blank" : undefined} rel={whatsapp ? "noreferrer" : undefined}><MessageCircle /> {whatsapp ? dining ? "Reservar" : "WhatsApp" : "Ver contacto"}</TrackedLink>
    </nav>
    <footer className="venue-footer venue-shell"><a className="venue-wordmark" href="#inicio">{entry.name}</a><span>{area}</span></footer>
  </main>;
}
