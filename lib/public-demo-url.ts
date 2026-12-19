export function getPublicDemoUrl(slug: string, style?: string | null): string {
  const configured = process.env.NEXT_PUBLIC_PUBLIC_URL?.trim();
  const baseUrl = new URL(configured || "https://oficina-virtual-navy.vercel.app");
  baseUrl.search = "";
  baseUrl.hash = "";
  const path = baseUrl.href.replace(/\/+$/, "") + "/demo/" + encodeURIComponent(slug);
  return style ? path + "?estilo=" + encodeURIComponent(style) : path;
}
