import { NextResponse, type NextRequest } from "next/server";
import { isPublicDeployment } from "./lib/public-deployment";

const publicAssets = new Set(["/favicon.ico", "/demo-paper-grain.svg", "/_next/image"]);

export function middleware(request: NextRequest) {
  if (!isPublicDeployment()) return NextResponse.next();

  const { pathname, searchParams } = request.nextUrl;
  if (pathname.startsWith("/demo/")) {
    if (!searchParams.has("editar")) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.searchParams.delete("editar");
    return NextResponse.redirect(url);
  }

  if (pathname === "/api/track" && request.method === "POST") return NextResponse.next();
  if (pathname.startsWith("/_next/static/") || publicAssets.has(pathname)) return NextResponse.next();

  return new NextResponse(null, { status: 404 });
}
