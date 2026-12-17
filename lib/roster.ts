export const roster = {
  shepard: { name: "Shepard", role: "Coordinación", active: "Coordinando" },
  arthur: { name: "Arthur Morgan", role: "Prospección", active: "Rastreando" },
  lara: { name: "Lara Croft", role: "Diseño", active: "Diseñando" },
  kratos: { name: "Kratos", role: "Auditoría", active: "Auditando" },
} as const;

export type Agent = keyof typeof roster;
export function isAgent(value: unknown): value is Agent {
  return typeof value === "string" && Object.hasOwn(roster, value);
}
export const seal = "Está listo. Puedes enviarlo.";
