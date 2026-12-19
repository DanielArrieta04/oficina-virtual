"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import type { DemoEvent } from "@/lib/demo-tracking";

export function trackDemo(slug: string, event: DemoEvent) {
  if (new URLSearchParams(window.location.search).get("editar") === "1") return;
  const data = JSON.stringify({ slug, event });
  try {
    if (navigator.sendBeacon?.("/api/track", new Blob([data], { type: "application/json" }))) return;
  } catch {
    // Some embedded browsers restrict sendBeacon.
  }
  void fetch("/api/track", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: data, keepalive: true,
  }).catch(() => {});
}

export function DemoView({ slug }: { slug: string }) {
  const tracked = useRef<string | null>(null);
  useEffect(() => {
    if (tracked.current === slug || new URLSearchParams(window.location.search).get("editar") === "1") return;
    tracked.current = slug;
    trackDemo(slug, "view");
  }, [slug]);
  return null;
}

export function TrackedLink({ slug, event, ...props }: ComponentProps<"a"> & { slug: string; event?: "maps" | "whatsapp" }) {
  function track() {
    if (event) trackDemo(slug, event);
  }

  return <a {...props} onClick={track} onAuxClick={(click) => { if (click.button === 1) track(); }} />;
}
