"use client";

import { Check, Copy, PanelsTopLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

export function LayoutPicker({ selected, options, inspection, publicOrigin }: { selected: string; options: { label: string; value: string }[]; inspection?: string[][]; publicOrigin?: string }) {
  const router = useRouter();
  const inspectorId = useId();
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
        if (!options.some((option) => option.value === layout)) return;
        setFeedback("");
        const url = new URL(window.location.href);
        url.searchParams.set("estilo", layout);
        url.searchParams.set("editar", "1");
        router.replace(url.pathname + url.search + url.hash, { scroll: false });
      }}>
        {options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </label>
    <button type="button" onClick={copyClientLink} aria-label="Copiar enlace para el cliente" title="Copiar enlace para el cliente">
      {feedback === "Enlace copiado" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
    </button>
    {inspection && <>
      <button className="venue-tokens-toggle" type="button" popoverTarget={inspectorId}>Ver tokens</button>
      <aside className="venue-token-popover" id={inspectorId} popover="auto" aria-label="Tokens del estilo activo">
        <strong>Tokens del estilo activo</strong>
        <dl>{inspection.map(([label, value]) => <div key={label}>
          <dt>{label}</dt><dd>{/^#|^rgba?\(/i.test(value) && <span aria-hidden="true" style={{ backgroundColor: value }} />}<code>{value}</code></dd>
        </div>)}</dl>
      </aside>
    </>}
    <span className="venue-share-feedback" role="status">{feedback}</span>
  </div>;
}
