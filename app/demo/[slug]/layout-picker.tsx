"use client";

import { PanelsTopLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { demoLayouts, isDemoLayout, type DemoLayout } from "@/lib/demo-layout";

export function LayoutPicker({ selected }: { selected: DemoLayout }) {
  const router = useRouter();

  return <label className="venue-layout-picker">
    <PanelsTopLeft aria-hidden="true" />
    <span className="sr-only">Estilo visual de la demo</span>
    <select value={selected} onChange={(event) => {
      const layout = event.target.value;
      if (!isDemoLayout(layout)) return;
      const url = new URL(window.location.href);
      url.searchParams.set("estilo", layout);
      router.replace(url.pathname + url.search + url.hash, { scroll: false });
    }}>
      {Object.entries(demoLayouts).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
  </label>;
}
