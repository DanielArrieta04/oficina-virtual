"use client";

import { ChevronDown, Check } from "lucide-react";
import { useEffect, useRef } from "react";
import type { Agent } from "@/lib/roster";

const steps = [
  { id: "arthur", name: "Arthur", guide: "Arthur rastrea en Bogotá", help: "Busca negocios por sector y barrio.", status: "Arthur está buscando prospectos…" },
  { id: "lara", name: "Lara", guide: "Lara diseña la demo", help: "Redacta y arma la página del negocio.", status: "Lara está redactando la demo…" },
  { id: "kratos", name: "Kratos", guide: "Kratos audita calidad", help: "Revisa el texto y los enlaces.", status: "Kratos está revisando el texto y los enlaces…" },
  { id: "approval", name: "Tu aprobación", guide: "Tú das el Va y envías por WhatsApp", help: "Aprueba la demo y copia el mensaje.", status: "Guardando tu aprobación…" },
] as const;

export type Workflow = { kind: "search" | "mission" | "demo" | "batch" | "approval"; since: number; zone?: string };

export function MissionGuide() {
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const guide = details.current;
    if (!guide) return;
    if (localStorage.getItem("hq-flow-guide") === "closed") guide.open = false;
    const remember = () => localStorage.setItem("hq-flow-guide", guide.open ? "open" : "closed");
    guide.addEventListener("toggle", remember);
    return () => guide.removeEventListener("toggle", remember);
  }, []);

  return <details className="mission-guide" ref={details} open>
    <summary><strong>Cómo funciona la oficina</strong><ChevronDown aria-hidden="true" /></summary>
    <ol>{steps.map((step, index) => <li key={step.id}>
      <span aria-hidden="true">{index + 1}</span><div><strong>{step.guide}</strong><small>{step.help}</small></div>
    </li>)}</ol>
  </details>;
}

type Activity = { busy: boolean; task: string | null; since: number | null; completed: number | null };

export function MissionTracker({ workflow, agents, simulated }: { workflow: Workflow; agents: Record<Agent, Activity>; simulated: boolean }) {
  const allowed = workflow.kind === "search" ? steps.slice(0, 1) : workflow.kind === "approval" ? steps.slice(3)
    : workflow.kind === "mission" ? steps : steps.slice(1);
  const activeAgent = [...allowed].reverse().find(({ id }) => {
    if (id === "approval") return false;
    const activity = agents[id];
    return activity.busy && activity.since !== null && activity.since >= workflow.since;
  });
  const lastDone = allowed.findLastIndex(({ id }) => id !== "approval" && (agents[id].completed ?? 0) >= workflow.since);
  const coordinating = workflow.kind === "mission" && !activeAgent && lastDone === -1 && (agents.shepard.completed ?? 0) < workflow.since;
  const current = activeAgent?.id ?? (coordinating ? null : allowed[Math.min(lastDone + 1, allowed.length - 1)].id);
  const message = coordinating ? "Shepard está coordinando la misión…"
    : current === "arthur" && workflow.zone && !simulated ? "Arthur está consultando Google Maps en " + workflow.zone + "…"
    : current === "arthur" && workflow.zone ? "Arthur está buscando fichas simuladas en " + workflow.zone + "…"
    : current === "approval" && workflow.kind !== "approval" ? "Preparando el resultado para tu revisión…"
    : steps.find(({ id }) => id === current)?.status ?? "Preparando la tarea…";

  return <div className="mission-tracker">
    <p role="status"><span aria-hidden="true" />{message}</p>
    {allowed.length > 1 && <ol aria-label="Avance de la misión">
      {allowed.map(({ id, name }, index) => {
        const done = index <= lastDone && id !== current;
        return <li key={id} aria-current={id === current ? "step" : undefined} className={done ? "mission-step-done" : undefined}>
          {done && <Check aria-label="Completado" />}{name}
        </li>;
      })}
    </ol>}
  </div>;
}
