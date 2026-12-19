"use client";

import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronRight, ClipboardCheck, Command, Compass, Copy, Link2, MapPin, Moon, PencilRuler, Radar, ShieldCheck, Star, Sun, X } from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ContactRescue } from "@/components/ContactRescue";
import { commercialStatuses, demoLinkFor, isCommercialStatus, salesPitch, type CommercialStatus } from "@/lib/growth";
import { isDemoCopy } from "@/lib/demo-copy";
import { canEditContact } from "@/lib/contact";
import { MissionGuide, MissionTracker, type Workflow } from "@/components/MissionGuide";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { parseOrder } from "@/lib/query";
import { roster, type Agent } from "@/lib/roster";
import type { snapshot } from "@/lib/agents";

type Snapshot = Awaited<ReturnType<typeof snapshot>>;
type Entry = Snapshot["prospects"][number];
type DemoResult = { output: string; updated: boolean; accepted: boolean };
type Message = { id: string; input: string; output: string };

const OfficeScene3D = dynamic(() => import("@/components/OfficeScene3D"), {
  ssr: false,
  loading: () => <div className="office-scene-loading" role="status">Cargando la oficina 3D…</div>,
});
const columns = [
  { id: "arthur", title: "Bitácora de Arthur", icon: Radar, empty: "Los prospectos nuevos aparecerán aquí." },
  { id: "lara", title: "Mesa de Lara", icon: PencilRuler, empty: "Aquí toman forma las propuestas." },
  { id: "kratos", title: "Filtro de Kratos", icon: ShieldCheck, empty: "Las entregas con correcciones aparecen aquí." },
  { id: "ready", title: "Listos para el Va", icon: ClipboardCheck, empty: "Aquí llegan las demos con sello de Kratos." },
];

async function request<T>(url: string, payload?: object, method = "POST"): Promise<T> {
  const response = await fetch(url, payload ? {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  } : { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
  return data;
}

export function Dashboard({ initial, simulated, localChat }: { initial: Snapshot; simulated: boolean; localChat: boolean }) {
  const [data, setData] = useState(initial);
  const [dark, setDark] = useState(false);
  const [order, setOrder] = useState("");
  const [stage, setStage] = useState("arthur");
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [batch, setBatch] = useState<{ current: number; total: number } | null>(null);
  const [batchIssues, setBatchIssues] = useState<string[]>([]);
  const [commercialPending, setCommercialPending] = useState<string | null>(null);
  const [agent, setAgent] = useState<Agent | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("hq-theme") === "dark";
    document.documentElement.dataset.theme = saved ? "dark" : "light";
    const frame = requestAnimationFrame(() => setDark(saved));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    let stopped = false;
    const refresh = () => {
      request<Snapshot>("/api/agents/run").then((next) => { if (!stopped) setData(next); }).catch(() => {});
    };
    if (workflow || agent) refresh();
    const interval = setInterval(refresh, workflow || agent ? 650 : 5000);
    return () => { stopped = true; clearInterval(interval); };
  }, [workflow, agent]);

  async function launch(event: FormEvent) {
    event.preventDefault();
    if (!order.trim() || running || pending || batch) return;
    const searchOnly = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "search";
    setWorkflow({ kind: searchOnly ? "search" : "mission", since: Date.now(), zone: parseOrder(order).zone });
    setRunning(true);
    setNotice("");
    try {
      const message = searchOnly
        ? (await request<{ report: string }>("/api/places/search", parseOrder(order))).report
        : (await request<{ output: string }>("/api/agents/run", { agent: "shepard", input: order, mission: true })).output;
      setData(await request<Snapshot>("/api/agents/run"));
      setNotice(message);
      setStage(searchOnly ? "arthur" : "ready");
      setOrder("");
    } catch (error) { setNotice((error as Error).message); }
    finally { setRunning(false); setWorkflow(null); }
  }

  async function approve(entry: Entry) {
    setWorkflow({ kind: "approval", since: Date.now() });
    setPending(entry.slug);
    try {
      await request("/api/prospects/approve", { slug: entry.slug });
      setData(await request<Snapshot>("/api/agents/run"));
      setNotice(entry.name + " quedó aprobado.");
    } catch (error) { setNotice((error as Error).message); }
    finally { setPending(null); setWorkflow(null); }
  }

  async function design(entry: Entry) {
    setWorkflow({ kind: "demo", since: Date.now() });
    setPending(entry.slug);
    setNotice("");
    try {
      const result = await request<DemoResult>("/api/agents/run", { agent: "lara", slug: entry.slug, regenerate: entry.stage !== "arthur" });
      setData(await request<Snapshot>("/api/agents/run"));
      if (result.updated) setStage(result.accepted ? "ready" : "kratos");
      setNotice(result.output);
    } catch (error) { setNotice((error as Error).message); }
    finally { setPending(null); setWorkflow(null); }
  }

  const demos = data.prospects.filter((entry) => entry.source === "sample" || entry.stage !== "arthur");
  const busy = running || pending !== null || batch !== null;

  async function regenerateAll() {
    if (busy || !demos.length) return;
    setWorkflow({ kind: "batch", since: Date.now() });
    setBatch({ current: 0, total: demos.length });
    setBatchIssues([]);
    setNotice("");
    let updated = 0;
    let accepted = 0;
    const issues: string[] = [];
    try {
      for (const [index, entry] of demos.entries()) {
        try {
          const result = await request<DemoResult>("/api/agents/run", { agent: "lara", slug: entry.slug, regenerate: true });
          if (result.updated) updated++;
          if (result.accepted) accepted++;
          else issues.push(entry.name + " · " + result.output);
          if (/Gemini HTTP (401|403|429)/.test(result.output)) break;
        } catch (error) {
          const message = (error as Error).message;
          issues.push(entry.name + " · " + message);
          if (/GEMINI_API_KEY|Gemini HTTP (401|403|429)/.test(message)) break;
        }
        setBatch({ current: index + 1, total: demos.length });
      }
      setData(await request<Snapshot>("/api/agents/run"));
    } catch (error) {
      issues.push((error as Error).message);
    } finally {
      setBatchIssues(issues);
      setNotice(updated + " de " + demos.length + " demos actualizadas · " + accepted + " con sello de Kratos.");
      setBatch(null);
      setWorkflow(null);
    }
  }

  async function rescueContact(slug: string, contact: { whatsapp: string; maps: string }) {
    setPending(slug);
    setNotice("");
    try {
      const result = await request<{ accepted: boolean; output: string }>("/api/prospects/contact", { slug, ...contact });
      setData(await request<Snapshot>("/api/agents/run"));
      if (result.accepted) setStage("ready");
      setNotice(result.output);
      return result.accepted ? null : result.output;
    } catch (error) {
      return (error as Error).message;
    } finally {
      setPending(null);
    }
  }

  async function updateCommercial(slug: string, status: CommercialStatus) {
    setCommercialPending(slug);
    try {
      await request("/api/prospects/commercial", { slug, status });
      setData((current) => ({ ...current, prospects: current.prospects.map((entry) =>
        entry.slug === slug ? { ...entry, commercialStatus: status } : entry) }));
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setCommercialPending(null);
    }
  }

  async function copyPitch(entry: Entry) {
    try {
      await navigator.clipboard.writeText(salesPitch(entry));
      setNotice("Mensaje de " + entry.name + " copiado.");
    } catch { setNotice("El navegador no permitió acceder al portapapeles."); }
  }

  return <div className="office">
    <header className="mast"><div className="mast-inner">
      <Link className="brand" href="/"><span className="brand-mark"><Command /></span><span>HQ Bogotá<small>Oficina virtual de agentes</small></span></Link>
      <div className="mast-actions">
        <span className="system-label"><i />{simulated ? "Datos simulados" : "Google Places conectado"}</span>
        <button className="icon-button" aria-label={dark ? "Activar modo claro" : "Activar modo oscuro"} onClick={() => {
          const theme = dark ? "light" : "dark";
          document.documentElement.dataset.theme = theme;
          localStorage.setItem("hq-theme", theme);
          setDark(!dark);
        }}>{dark ? <Sun /> : <Moon />}</button>
      </div>
    </div></header>

    <main className="workspace">
      <MissionGuide />
      <section className="intro">
        <div><div className="kicker"><Compass /> Operaciones en Bogotá</div><h1>Centro de mando<span>.</span></h1><p>De la búsqueda local a una demo lista para aprobar.</p></div>
        <div className="intro-location"><MapPin /><span>Bogotá, Colombia<br /><small>Zona de operación</small></span></div>
      </section>

      <section aria-labelledby="mission" className="mission">
        <div className="mission-label"><div className="mission-icon"><ArrowDownRight /></div><div><h2 id="mission">Lanzador de misión</h2><span>Busca prospectos o encarga el flujo completo</span></div></div>
        <form onSubmit={launch} className="mission-form">
          <input aria-label="Orden para Shepard" required maxLength={250} placeholder="Buscar clínicas estéticas en Usaquén sin web" value={order} onChange={(event) => setOrder(event.target.value)} />
          <button className="icon-button search-button" type="submit" value="search" disabled={busy} title="Arthur busca negocios por sector y barrio y los guarda en su bitácora."><Radar /> Buscar</button>
          <button className="primary" type="submit" value="mission" disabled={busy} title="Shepard coordina la búsqueda de Arthur, el diseño de Lara y la auditoría de Kratos. Tú apruebas el resultado.">{running ? "Ejecutando…" : "Lanzar misión"} <ArrowRight /></button>
        </form>
      </section>

      {workflow && <MissionTracker workflow={workflow} agents={data.agents} simulated={simulated} />}

      <section aria-labelledby="squad" className="section">
        <div className="section-title"><h2 id="squad">Oficina virtual 3D</h2><span>{Object.values(data.agents).filter((item) => item.busy).length} de 4 en actividad</span></div>
        <OfficeScene3D agents={data.agents} openAgent={setAgent} />
      </section>

      <section aria-labelledby="pipeline" className="section pipeline">
        <div className="section-title"><h2 id="pipeline">Pipeline de Bogotá</h2><div className="pipeline-actions"><span>{data.prospects.length} prospectos</span><button className="regenerate-button" disabled={busy || !demos.length} title="Lara regenera las demos existentes con Gemini y Kratos vuelve a auditarlas." onClick={regenerateAll}>{batch ? "Regenerando " + batch.current + " de " + batch.total + "…" : "Regenerar todas las demos"}</button></div></div>
        {batch && <progress className="demo-progress" aria-label="Demos procesadas" max={batch.total} value={batch.current} />}
        {batchIssues.length > 0 && <details className="demo-batch-results"><summary>Revisar {batchIssues.length} incidencias del lote</summary><ul>{batchIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul></details>}
        {data.fieldLog && <p className="field-log">{data.fieldLog}</p>}
        <div className="mobile-stages" aria-label="Etapas del pipeline">{columns.map((column) =>
          <button key={column.id} type="button" aria-pressed={stage === column.id} onClick={() => setStage(column.id)}>{column.title}</button>)}</div>
        <div className="pipeline-grid">{columns.map(({ id, title, empty, icon: Icon }) => {
          const entries = data.prospects.filter((entry) => entry.stage === id);
          return <section key={id} aria-label={title} className={"lane" + (stage === id ? " lane-selected" : "")}>
            <div className="lane-heading"><Icon /><h3>{title}</h3><span>{entries.length}</span></div>
            {entries.length ? entries.map((entry) => <article className="prospect" key={entry.slug}>
              <div className="prospect-meta">{entry.sector}{entry.source === "sample" ? <span>Simulación</span> : <span>Prioridad {entry.priority}</span>}</div>
              <h4>{entry.name}</h4>
              <div className="prospect-detail"><MapPin /> {entry.zone}{entry.rating !== null && <><Star /> {entry.rating.toFixed(1)} <span>({entry.reviews ?? 0})</span></>}</div>
              <p>{id === "kratos" || id === "ready" ? entry.verdict : entry.diagnosticoComercial}</p>
              {id === "arthur" && <div className="prospect-contact">{entry.phone || "Contacto simulado"} · {entry.website ? <a href={entry.website} target="_blank" rel="noreferrer">Ver sitio</a> : "Sin web en ficha"}</div>}
              <div className="prospect-actions">
                {(entry.stage !== "arthur" || entry.source === "sample") && <a href={"/demo/" + encodeURIComponent(entry.slug) + "?editar=1"}>Ver demo <ArrowUpRight /></a>}
                {entry.stage !== "arthur" && isDemoCopy(entry.demoCopy) && <CopyPublicLink entry={entry} onError={() => setNotice("El navegador no permitió acceder al portapapeles.")} />}
                {id === "ready" && <button title="Copia el texto y el enlace de la demo. Tú decides cuándo enviarlo por WhatsApp." onClick={() => copyPitch(entry)} aria-label={"Copiar mensaje de WhatsApp para " + entry.name}><Copy /> Copiar mensaje de WhatsApp</button>}
              </div>
              <button className={id === "ready" ? "regenerate-button" : "primary approve"} disabled={busy} title="Lara genera la demo y Kratos revisa el nuevo contenido antes de pasar a aprobación." onClick={() => design(entry)}>{pending === entry.slug ? "En proceso…" : id === "arthur" ? "Enviar a Lara" : id === "ready" ? "Regenerar demo" : "Revisar demo"} <ChevronRight /></button>
              {canEditContact(entry) && <ContactRescue slug={entry.slug} name={entry.name} existingWhatsapp={entry.whatsappOverride} existingMaps={entry.mapsUrl} pending={busy} onSave={rescueContact} />}
              {id === "ready" && <div className="prospect-growth">
                <dl aria-label="Actividad de la demo">
                  <div><dt>Visitas</dt><dd>{entry.metrics?.views ?? 0}</dd></div>
                  <div><dt>Clics WhatsApp</dt><dd>{entry.metrics?.whatsappClicks ?? 0}</dd></div>
                  <div><dt>Clics Maps</dt><dd>{entry.metrics?.mapsClicks ?? 0}</dd></div>
                  <div><dt>Formularios</dt><dd>{entry.metrics?.formSubmits ?? 0}</dd></div>
                </dl>
                <label>Estado comercial
                  <select value={entry.commercialStatus} disabled={commercialPending !== null}
                    onChange={(event) => { if (isCommercialStatus(event.target.value)) void updateCommercial(entry.slug, event.target.value); }}>
                    {Object.entries(commercialStatuses).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
                  </select>
                </label>
              </div>}
              {id === "ready" && (entry.approvedAt ? <div className="approved"><Check /> Aprobado</div> : <button className="primary approve" disabled={busy} title="Registra tu aprobación de la demo auditada. El envío por WhatsApp queda en tus manos." onClick={() => approve(entry)}>Dar el Va <ChevronRight /></button>)}
            </article>) : <div className="empty">{empty}</div>}
          </section>;
        })}</div>
      </section>
      <p className="feedback" role="status">{notice}</p>
    </main>
    {agent && <AgentDrawer key={agent} agent={agent} local={localChat} onClose={() => setAgent(null)} />}
  </div>;
}

function CopyPublicLink({ entry, onError }: { entry: Entry; onError: () => void }) {
  const [copied, setCopied] = useState(false);
  const reset = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (reset.current !== null) clearTimeout(reset.current);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(demoLinkFor(entry));
      if (reset.current !== null) clearTimeout(reset.current);
      setCopied(true);
      reset.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      onError();
    }
  }

  return <button type="button" onClick={copy}>
    {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}
    <span aria-live="polite">{copied ? "Link copiado" : "Copiar link público"}</span>
  </button>;
}

function AgentDrawer({ agent, local, onClose }: { agent: Agent; local: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<"chat" | "profile">("chat");
  const [activity, setActivity] = useState<Message[]>([]);
  const [profile, setProfile] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let stopped = false;
    request<{ profile: string; activity: Message[] }>("/api/agents/" + agent).then((result) => {
      if (!stopped) { setActivity(result.activity); setProfile(result.profile); setLoaded(true); }
    }).catch((error) => { if (!stopped) setFeedback(error.message); });
    return () => { stopped = true; };
  }, [agent]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setFeedback("");
    try {
      if (view === "profile") {
        await request("/api/agents/" + agent, { profile }, "PUT");
        setFeedback("Perfil guardado.");
      } else {
        const { output } = await request<{ output: string }>("/api/agents/run", { agent, input });
        setActivity((previous) => [...previous, { id: crypto.randomUUID(), input, output }]);
        setInput("");
      }
    } catch (error) { setFeedback((error as Error).message); }
    finally { setBusy(false); }
  }

  return <dialog ref={dialog} className="drawer" onClose={onClose} aria-labelledby="drawer-title">
    <header className="drawer-head"><div><span className="kicker">{roster[agent].role}</span><h2 id="drawer-title">{roster[agent].name}</h2></div><button className="icon-button" onClick={() => dialog.current?.close()} aria-label="Cerrar"><X /></button></header>
    <div className="drawer-tabs"><button aria-pressed={view === "chat"} disabled={busy} onClick={() => setView("chat")}>Chat aislado</button><button aria-pressed={view === "profile"} disabled={busy} onClick={() => setView("profile")}>Perfil Markdown</button></div>
    <form className="drawer-body" onSubmit={submit}>
      {view === "chat" ? <>
        {local && <p className="chat-mode">Modo local · respuestas predefinidas</p>}
        <div className="messages" aria-live="polite">{activity.length ? activity.map((entry) => <div key={entry.id}><p className="user-message">{entry.input}</p><p>{entry.output}</p></div>) : <p>{loaded ? "Inicia una conversación con este agente." : "Cargando conversación…"}</p>}</div>
        <textarea required maxLength={1500} rows={3} aria-label="Mensaje" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Escribe una instrucción…" />
      </> : <textarea className="profile-editor" required maxLength={12000} aria-label="Perfil Markdown" disabled={!loaded} value={profile} onChange={(event) => setProfile(event.target.value)} />}
      <button className="primary" disabled={busy || !loaded}>{busy ? "Procesando…" : view === "chat" ? "Enviar mensaje" : "Guardar perfil"} <ArrowRight /></button>
      <span role="status">{feedback}</span>
    </form>
  </dialog>;
}
