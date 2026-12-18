"use client";

import { Check, Copy, PanelsTopLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { demoLayouts, isDemoLayout, type DemoLayout } from "@/lib/demo-layout";

export function LayoutPicker({ selected, publicOrigin }: { selected: DemoLayout; publicOrigin?: string }) {
  const router = useRouter();
  const [feedback, setFeedback] = useState("");

  async function copyClientLink() {
    try {
      const url = new URL(window.location.pathname, publicOrigin || window.location.origin);
      url.searchParams.set("estilo", selected);
      await navigator.clipboard.writeText(url.href);
      setFeedback("Enlace copiado");
    } catch {
      setFeedback("No se pudo copiar el enlace");
    }
  }

  return <div className="venue-layout-picker">
    <label>
      <PanelsTopLeft aria-hidden="true" />
      <span className="sr-only">Cambiar estilo de la demo</span>
      <select value={selected} onChange={(event) => {
        const layout = event.target.value;
        if (!isDemoLayout(layout)) return;
        setFeedback("");
        const url = new URL(window.location.href);
        url.searchParams.set("estilo", layout);
        url.searchParams.set("editar", "1");
        router.replace(url.pathname + url.search + url.hash, { scroll: false });
      }}>
        {Object.entries(demoLayouts).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
    <button type="button" onClick={copyClientLink} aria-label="Copiar enlace para el cliente" title="Copiar enlace para el cliente">
      {feedback === "Enlace copiado" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </button>
    <span className="venue-share-feedback" role="status">{feedback}</span>
  </div>;
}
