const templates = {
  construccion: {
    label: "Construcción e inmobiliaria", accent: "#a4432c", paper: "#f8f5ee",
    headline: "Construcción y proyectos inmobiliarios", section: "Proyectos y servicios",
    description: "Conoce nuestras soluciones y cuéntanos qué proyecto tienes en mente.",
    items: "Construcción | Planeación y ejecución de obra.\nRemodelaciones | Adecuación de espacios.",
    image: "https://images.unsplash.com/photo-1595330449916-e7c3e1962bd3?auto=format&fit=crop&w=1450&q=82"
  },
  gastronomia: {
    label: "Restaurantes y cafés", accent: "#8b3c28", paper: "#fff5e6",
    headline: "Un buen lugar para comer", section: "En la carta",
    description: "Explora la carta y encuentra tu próxima visita.",
    items: "Entradas | Para empezar o compartir.\nPlatos principales | Consulta las opciones del día.\nBebidas | Elige con qué acompañar tu plato."
  },
  servicios: {
    label: "Servicios profesionales", accent: "#245d52", paper: "#f2f8f3",
    headline: "Servicios para lo que necesitas resolver", section: "Cómo te podemos ayudar",
    description: "Cuéntanos qué necesitas y conversemos sobre las opciones.",
    items: "Consulta inicial | Revisamos tu necesidad.\nServicio a medida | Definimos alcance y próximos pasos."
  },
  comercio: {
    label: "Comercio y catálogos", accent: "#3f517a", paper: "#f4f6fa",
    headline: "Encuentra lo que estás buscando", section: "Catálogo",
    description: "Explora las categorías y consulta por disponibilidad.",
    items: "Productos destacados | Explora la selección.\nPedidos | Pregunta por opciones de compra."
  },
  libre: {
    label: "General · cualquier sector", accent: "#5a4d38", paper: "#faf6ec",
    headline: "", section: "Qué hacemos", description: "", items: ""
  }
};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function validUrl(value, protocols = ["https:", "http:"]) {
  try {
    const parsed = new URL(value);
    return protocols.includes(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
}

function initialDemo(company, key) {
  const template = templates[key];
  return {
    template: key, headline: template.headline || company.name,
    description: template.description, section: template.section, items: template.items,
    image: template.image || "", link: ""
  };
}

function suggestTemplate(sector) {
  const normalized = sector.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  if (/construc|inmobili|arquitect|obra/.test(normalized)) return "construccion";
  if (/gastronom|restaurante|cafe|panader|comida/.test(normalized)) return "gastronomia";
  if (/tienda|comercio|retail/.test(normalized)) return "comercio";
  if (/servicio|consultor|asesor/.test(normalized)) return "servicios";
  return "libre";
}

function demoHtml(company, demo) {
  const theme = templates[demo.template];
  const image = validUrl(demo.image);
  const contact = validUrl(demo.link, ["https:", "http:", "mailto:", "tel:"]);
  const cards = demo.items.split("\n").filter(line => line.trim()).map(line => {
    const [title, ...description] = line.split("|");
    if (!title.trim()) return "";
    return `<article class="card"><h3>${escapeHtml(title.trim())}</h3><p>${escapeHtml(description.join("|").trim())}</p></article>`;
  }).join("");
  const name = escapeHtml(company.name);
  const place = escapeHtml(company.city);
  const section = escapeHtml(demo.section);
  const mark = escapeHtml(company.name.slice(0, 1).toUpperCase());
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${name} · Propuesta web</title>
<style>${demoStyle}
:root{--paper:${theme.paper};--accent:${theme.accent}}
.proposal{font-size:12px;color:var(--muted)}.hero-description{margin-bottom:24px}
.hero.simple{grid-template-columns:1fr}.hero.simple .hero-copy{max-width:900px}
.card{overflow-wrap:anywhere}h1{font-size:clamp(42px,6vw,86px);overflow-wrap:anywhere}
.brand{overflow-wrap:anywhere}.contact .button{background:var(--paper);color:var(--ink)}
</style></head><body id="inicio">
<a class="skip button" href="#contenido">Ir al contenido</a>
<header><div class="wrap"><a class="brand" href="#inicio"><span class="mark" aria-hidden="true">${mark}</span><span>${name}<small>${escapeHtml(company.sector)}</small></span></a><span class="proposal">Propuesta web</span></div></header>
<main id="contenido">
<section class="hero wrap${image ? "" : " simple"}" aria-labelledby="titulo"><div class="hero-copy">
<p class="eyebrow">${place}</p><h1 id="titulo">${escapeHtml(demo.headline)}</h1>
<p class="hero-description">${escapeHtml(demo.description)}</p><div class="actions">
${cards ? `<a class="button" href="#catalogo">${section} ↓</a>` : ""}
<a class="${cards ? "text-link" : "button"}" href="#contacto">Contacto</a></div></div>
${image ? `<figure><img src="${escapeHtml(image)}" referrerpolicy="no-referrer" alt="" width="1450" height="1100"><figcaption>Imagen de referencia</figcaption></figure>` : ""}
</section>
${cards ? `<section class="catalog wrap" id="catalogo"><div class="catalog-head"><h2>${section}</h2></div><div class="grid">${cards}</div></section>` : ""}
</main>
<footer class="contact" id="contacto"><div class="wrap"><div class="contact-main"><div><h2>Hablemos</h2><p>${place}</p></div>
${contact ? `<a class="button" href="${escapeHtml(contact)}">Contactar ↗</a>` : "<p>Canal de contacto por confirmar</p>"}
</div><div class="footer-note"><span>${name}</span><span>Propuesta de sitio web</span></div></div></footer>
</body></html>`;
}
