"use client";

import { ArrowRight, PencilLine } from "lucide-react";
import { useState, type FormEvent } from "react";

export function ContactRescue({ slug, name, existingWhatsapp, existingMaps, pending, onSave }: {
  slug: string;
  name: string;
  existingWhatsapp: string | null;
  existingMaps: string | null;
  pending: boolean;
  onSave: (slug: string, contact: { whatsapp: string; maps: string }) => Promise<string | null>;
}) {
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    const issue = await onSave(slug, { whatsapp: String(fields.get("whatsapp") ?? ""), maps: String(fields.get("maps") ?? "") });
    if (issue) setError(issue);
  }

  return <details className="contact-rescue">
    <summary><PencilLine /> Completar contacto<span className="sr-only"> de {name}</span></summary>
    <form onSubmit={submit}>
      <label>Teléfono o WhatsApp<input name="whatsapp" type="text" inputMode="tel" autoComplete="off" maxLength={220}
        placeholder={existingWhatsapp ? "+" + existingWhatsapp : "+57 300 000 0000"} /></label>
      <label>Enlace de Google Maps<input name="maps" type="url" autoComplete="off" maxLength={800}
        placeholder={existingMaps || "https://maps.app.goo.gl/…"} /></label>
      <p>Deja vacío el dato que quieras conservar.</p>
      <button className="primary" disabled={pending}>{pending ? "Kratos está revisando…" : "Guardar y volver a auditar"} <ArrowRight /></button>
      {error && <p className="contact-rescue-error" role="alert">{error}</p>}
    </form>
  </details>;
}
