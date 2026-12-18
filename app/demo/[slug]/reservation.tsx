"use client";

import { ArrowUpRight } from "lucide-react";
import { useState, type FormEvent } from "react";

export function Reservation({ whatsapp, name, dining, instant = false }: { whatsapp: string; name: string; dining: boolean; instant?: boolean }) {
  const [link, setLink] = useState("");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const date = String(data.get("date") || "");
    const day = date ? new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z")) : "";
    const time = String(data.get("time") || "");
    const people = dining ? String(data.get("people") || "") : "";
    const message = [
      "Hola, equipo de " + name + ". Soy " + String(data.get("name")).trim() + ".",
      dining ? "Quisiera consultar disponibilidad para una reserva." : "Quisiera coordinar una consulta.",
      day ? "Fecha preferida: " + day + "." : "",
      time ? "Hora preferida: " + time + "." : "",
      people ? "Personas: " + people + "." : "",
      String(data.get("details") || "").trim(),
    ].filter(Boolean).join("\n");
    const url = new URL(whatsapp);
    url.searchParams.set("text", message);
    if (instant) window.location.assign(url.href);
    else setLink(url.href);
  }

  return <form className="venue-form" onSubmit={prepare} onChange={() => setLink("")}>
    <label>Nombre<input name="name" autoComplete="given-name" maxLength={70} required placeholder="Tu nombre" /></label>
    <div className="venue-form-row">
      <label>Fecha preferida<input type="date" name="date" min={today} /></label>
      <label>Hora preferida<input type="time" name="time" /></label>
      {dining && <label>Personas<input type="number" name="people" min="1" max="50" inputMode="numeric" placeholder="2" /></label>}
    </div>
    <label>{dining ? "Detalles de la reserva" : "Motivo de contacto"}<textarea name="details" rows={2} maxLength={280} /></label>
    {link ? <a className="venue-button" href={link} target="_blank" rel="noreferrer">Abrir WhatsApp <ArrowUpRight /></a>
      : <button className="venue-button" type="submit">{instant ? "Abrir WhatsApp" : "Preparar mensaje"} <ArrowUpRight /></button>}
  </form>;
}
