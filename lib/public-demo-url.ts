export function publicDemoUrl(slug: string, origin: string, style?: string) {
  const url = new URL("/demo/" + encodeURIComponent(slug),
    process.env.NEXT_PUBLIC_PUBLIC_URL?.trim() || origin);
  if (style) url.searchParams.set("estilo", style);
  return url.href;
}
