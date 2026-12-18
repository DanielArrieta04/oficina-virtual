export type Search = { sector: string; zone: string; withoutWebsite: boolean };

export function parseOrder(order: string): Search {
  const withoutWebsite = /\bsin (?:p[aá]gina(?: web)?|sitio(?: web)?|web)\b/i.test(order);
  const clean = order.replace(/[.!?]+$/, "").replace(/\bsin (?:p[aá]gina(?: web)?|sitio(?: web)?|web)\b/gi, "").trim();
  const parts = clean.split(/\s+en\s+/i);
  const zone = parts.length > 1 ? parts.pop()!.replace(/,?\s+Bogot[aá]$/i, "").trim() : "Bogotá";
  const sector = parts.join(" en ").replace(/^(?:buscar|busca|encuentra|encontrar|rastrear|rastrea|prospectar)\s+/i, "").trim();
  return { sector, zone, withoutWebsite };
}
