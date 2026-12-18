export const samples = [
  { slug: "estudio-dental-nogal", name: "Estudio Dental Nogal", zone: "Chapinero", sector: "Odontología", address: "Calle 76 con Carrera 11", phone: "", rating: 4.8, reviews: 64, services: ["Valoración odontológica", "Higiene oral", "Odontología estética"], stage: "arthur", diagnosis: "Una página de servicios y citas daría un punto de entrada a pacientes nuevos." },
  { slug: "casa-verbena", name: "Casa Verbena", zone: "Usaquén", sector: "Gastronomía", address: "Calle 119 con Carrera 6", phone: "", rating: 4.7, reviews: 112, services: ["Menú de temporada", "Almuerzos", "Reservas para grupos"], stage: "lara", diagnosis: "Un menú legible en móvil puede acortar el camino hacia la reserva." },
  { slug: "taller-umbria", name: "Taller Umbría", zone: "Chicó", sector: "Construcción", address: "Calle 93 con Carrera 14", phone: "", rating: 4.9, reviews: 28, services: ["Diseño arquitectónico", "Remodelación", "Dirección de obra"], stage: "ready", diagnosis: "Un portafolio organizado por tipo de obra ayudaría a calificar solicitudes." },
];

export function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function proposedServices(sector: string, types: string[] = []) {
  const value = normalize(sector + " " + types.join(" "));
  if (/odont|dentist|dental/.test(value)) return samples[0].services;
  if (/restaura|restaurant|gastro|cafeter|cafe/.test(value)) return samples[1].services;
  if (/construc|arquitect|remodel|general_contractor/.test(value)) return samples[2].services;
  if (/clinic|estetic|salud/.test(value)) return ["Consulta de servicios", "Información para la primera visita", "Solicitud de cita"];
  if (/gym|gimnas|fitness/.test(value)) return ["Clases y horarios", "Planes de entrenamiento", "Visita a las instalaciones"];
  if (/veterinar/.test(value)) return ["Consulta veterinaria", "Controles preventivos", "Orientación para la primera cita"];
  if (/salon|belleza|hair_care/.test(value)) return ["Servicios de cuidado personal", "Opciones de tratamiento", "Reserva de citas"];
  return ["Opciones de " + sector.toLowerCase(), "Disponibilidad y cotización en Bogotá"];
}
