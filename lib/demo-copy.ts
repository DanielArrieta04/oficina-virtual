import { isDemoLayout, recommendLayout, type DemoLayout } from "./demo-layout";
import { normalize } from "./catalog";

export type DemoCopy = {
  layout?: DemoLayout;
  designSystem?: string;
  headline: string;
  introduction: string;
  services: { title: string; description: string }[];
  trust: string;
};

export type DemoFacts = {
  name: string; zone: string; sector: string; address: string;
  rating?: number | null; reviews?: number | null; services?: unknown;
};

export const demoThemes = {
  food: { photo: "photo-1517248135467-4c7edcad34c4", alt: "Comedor con mesas de madera e iluminación cálida", label: "A la mesa", action: "Consultar una reserva", formTitle: "Una mesa para tu próxima visita" },
  health: { photo: "photo-1629909613654-28e377c37b09", alt: "Consultorio odontológico iluminado", label: "Tu visita", action: "Consultar una cita", formTitle: "Organiza tu visita" },
  architecture: { photo: "photo-1486406146926-c627a92ad1ab", alt: "Edificio contemporáneo en vidrio visto desde la calle", label: "Tu proyecto", action: "Conversar sobre un proyecto", formTitle: "Cuéntanos sobre tu proyecto" },
  studio: { photo: "photo-1497366754035-f200968a6e72", alt: "Interior de estudio con luz natural", label: "Planifica tu visita", action: "Consultar disponibilidad", formTitle: "Ponte en contacto" },
};

export function demoTheme(sector: string) {
  const value = normalize(sector);
  if (/restaura|gastro|cafe|bistro|comida|bar\b/.test(value)) return "food";
  if (/odont|dental|salud|clinic|medic|estetic/.test(value)) return "health";
  if (/arquitect|construc|remodel|inmobili/.test(value)) return "architecture";
  return "studio";
}

export function demoCategory(sector: string) {
  if (/odont|dental/.test(normalize(sector))) return "Odontología";
  return { food: "Gastronomía", health: "Salud", architecture: "Arquitectura y obra", studio: "Servicios" }[demoTheme(sector)];
}

export function shortDemoAddress(address: string) {
  return address.split(",")[0].replace(/\s*#.*$/, "").trim();
}

export function editorialCopy(facts: DemoFacts): DemoCopy {
  const { name, zone, sector } = facts;
  const area = zone.toLowerCase() === "bogotá" ? "Bogotá" : zone + ", Bogotá";
  const theme = demoTheme(sector);
  const layout = recommendLayout(sector, name);
  const trust = facts.rating != null
    ? "Consulta las valoraciones publicadas en Google Maps antes de tu visita a " + name + "."
    : "Consulta la ficha de " + name + " para organizar tu próxima visita.";
  if (theme === "food") return { layout,
    headline: "Tu próxima mesa en " + zone + ".",
    introduction: "Visita " + name + " en " + area + ". Consulta la carta y confirma disponibilidad antes de salir.",
    trust,
    services: [
      { title: "Carta del día", description: "Pregunta por la carta disponible y las opciones para tu visita." },
      { title: "Reserva de mesa", description: "Comparte la fecha, la hora y cuántas personas vienen para consultar disponibilidad." },
      { title: "Comidas en grupo", description: "Si estás organizando un encuentro, indica el tamaño del grupo al consultar." },
    ],
  };
  if (theme === "health") return { layout,
    headline: "Habla con el consultorio sobre lo que te preocupa.",
    introduction: "Ponte en contacto con " + name + " en " + area + " y elige cuándo te gustaría consultar.",
    trust,
    services: [
      { title: "Cuéntanos qué te preocupa", description: "Escríbele al equipo sobre el motivo de tu consulta y pregunta cómo puede orientarte." },
      { title: "Conoce las valoraciones", description: "Revisa la puntuación publicada en Google Maps al elegir a quién consultar." },
      { title: "Encuentra un momento para tu cita", description: "Comparte cuándo te queda bien y consulta la disponibilidad del consultorio." },
    ],
  };
  if (theme === "architecture") return { layout,
    headline: "Hablemos de tu próximo proyecto.",
    introduction: "Comparte el alcance, la ubicación y los plazos de tu proyecto con " + name + " en " + area + ".",
    trust,
    services: [
      { title: "Alcance y prioridades", description: "Describe el espacio, su uso previsto y lo que necesitas resolver." },
      { title: "Visita y punto de partida", description: "Comparte la ubicación y pregunta si conviene revisar planos o visitar el predio." },
      { title: "Conversación inicial", description: "Indica el plazo estimado y las decisiones que necesitas tomar primero." },
    ],
  };
  return { layout,
    headline: sector + " en " + zone + ".",
    introduction: "Consulta con " + name + " en " + area + " antes de visitar.",
    trust,
    services: [
      { title: sector, description: "Indica qué necesitas para que el equipo pueda orientar tu consulta." },
      { title: "Disponibilidad", description: "Comparte tu fecha preferida y confirma la disponibilidad con el equipo." },
      { title: "Ubicación y acceso", description: "Revisa la dirección publicada y consulta los detalles de acceso antes de salir." },
    ],
  };
}

export function isDemoCopy(value: unknown): value is DemoCopy {
  if (!value || typeof value !== "object") return false;
  const copy = value as Partial<DemoCopy>;
  const valid = (text: unknown, max: number) => typeof text === "string" && text.trim().length > 0 && text.length <= max;
  return (copy.layout === undefined || isDemoLayout(copy.layout))
    && (copy.designSystem === undefined || typeof copy.designSystem === "string") && valid(copy.headline, 90) && valid(copy.introduction, 260) && valid(copy.trust, 260)
    && Array.isArray(copy.services) && copy.services.length >= 3 && copy.services.length <= 4
    && copy.services.every((service) => service && valid(service.title, 65) && valid(service.description, 190));
}

export const filler = /lorem ipsum|servicios propuestos|pendiente de confirmar con el negocio|soluciones innovadoras|experiencia inolvidable|descubre los sabores|una experiencia unica|donde la pasion|lujo y sofisticacion|propuesta de sitio|borrador|al siguiente nivel|calidad que mereces|tu mejor version|compromiso con la excelencia/i;

export function genericDemoCopy(copy: DemoCopy) {
  const directoryCopy = /\b(?:cuenta con (?:una )?calificacion|(?:un espacio|somos un establecimiento) (?:ubicado|situado)|se encuentra ubicad[oa])\b/;
  if (directoryCopy.test(normalize(copy.headline + " " + copy.introduction))) return true;
  return [copy.headline, copy.introduction, copy.trust, ...copy.services.flatMap(({ title, description }) => [title, description])]
    .some((text) => filler.test(normalize(text)) || /https?:\/\/|<[^>]+>/.test(text));
}
