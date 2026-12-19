export const trackFields = {
  view: "views",
  whatsapp: "whatsappClicks",
  maps: "mapsClicks",
  form: "formSubmits",
} as const;

export type DemoEvent = keyof typeof trackFields;

export function isDemoEvent(value: unknown): value is DemoEvent {
  return typeof value === "string" && Object.hasOwn(trackFields, value);
}
