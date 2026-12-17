const byId = id => document.getElementById(id);
const storageKey = "oficina-virtual-v1";
const stages = ["Encontrada", "Revisada", "Contactada", "Respondió", "Demo", "Cliente", "Publicada", "Descartada"];
const examples = [
  { id: "ej-obra", name: "Estudio Obra Norte", sector: "Construcción", city: "Bogotá", stage: "Revisada", next: "Preparar propuesta de portafolio", opportunity: "Mostrar proyectos y ofrecer un canal para pedir cotizaciones." },
  { id: "ej-cafe", name: "Café La Esquina", sector: "Cafetería", city: "Medellín", stage: "Encontrada", next: "Revisar cómo comparten su carta", opportunity: "Mostrar el menú y la ubicación desde el celular." },
  { id: "ej-tienda", name: "Tienda Lumbre", sector: "Comercio", city: "Cali", stage: "Contactada", next: "Hacer seguimiento a la propuesta", opportunity: "Organizar productos en un catálogo consultable." }
].map(company => ({ ...company, example: true }));

const notice = byId("notice");
let companies = examples;
try {
  const stored = localStorage.getItem(storageKey);
  if (stored !== null) companies = JSON.parse(stored);
  if (!Array.isArray(companies)) throw new Error("Formato inválido");
} catch {
  companies = examples;
  notice.textContent = "No se pudo leer el tablero guardado. Se muestran los ejemplos.";
}

const record = byId("record");
const recordForm = byId("recordForm");
const editor = byId("editor");
const demoForm = byId("demoForm");
let recordId;
let demoId;

function options(labels) {
  return Object.entries(labels).map(([key, label]) => `<option value="${escapeHtml(key)}">${escapeHtml(label)}</option>`).join("");
}

const stageLabels = Object.fromEntries(stages.map(stage => [stage, stage]));
recordForm.elements.stage.innerHTML = options(stageLabels);
byId("stageFilter").innerHTML = options({ "": "Todas las etapas", ...stageLabels });
demoForm.elements.template.innerHTML = options(Object.fromEntries(
  Object.entries(templates).map(([key, template]) => [key, template.label])
));

function showView(view) {
  for (const button of document.querySelectorAll("[data-view]")) {
    const active = button.dataset.view === view;
    byId(button.dataset.view).hidden = !active;
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  byId("breadcrumb").textContent = view === "demos" ? "Demos" : "Prospectos";
  document.title = `Oficina virtual · ${byId("breadcrumb").textContent}`;
  byId("principal").focus();
}

function visibleCompanies() {
  const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const query = normalize(byId("search").value.trim());
  const stage = byId("stageFilter").value;
  return companies.filter(company => (!stage || company.stage === stage)
    && normalize([company.name, company.sector, company.city, company.next].join(" ")).includes(query));
}

function render() {
  const visible = visibleCompanies();
  const withDemo = companies.filter(company => company.demo);
  byId("count").textContent = visible.length;
  const stats = [
    ["En el tablero", companies.length],
    ["Con seguimiento", companies.filter(company => company.due && !["Publicada", "Descartada"].includes(company.stage)).length],
    ["Demos guardadas", withDemo.length]
  ];
  byId("stats").innerHTML = stats.map(([title, count]) => `<div class="stat">${title}<strong>${count}</strong></div>`).join("");
  byId("rows").innerHTML = visible.map(company => `
    <tr><td><button class="text-button" data-record="${company.id}">${escapeHtml(company.name)}</button>${company.example ? '<span class="example">Ejemplo</span>' : ""}
    <small>${escapeHtml([company.sector, company.city].filter(Boolean).join(" · "))}</small></td>
    <td><span class="stage" data-stage="${escapeHtml(company.stage)}">${escapeHtml(company.stage)}</span></td>
    <td>${escapeHtml(company.next || "Por definir")}<small>${escapeHtml(company.due || "")}</small></td>
    <td class="row-action"><button class="text-button" data-record="${company.id}" aria-label="Abrir ficha de ${escapeHtml(company.name)}">Abrir ↗</button></td></tr>`).join("")
    || '<tr><td colspan="4" class="empty">No hay empresas que coincidan con la búsqueda.</td></tr>';
  byId("demoList").innerHTML = withDemo.map(company => `
    <article class="demo-card"><div><h2>${escapeHtml(company.name)}</h2>
    <p class="muted">${templates[company.demo.template].label}${company.example ? " · Ejemplo" : ""}</p></div>
    <button data-demo="${company.id}">Abrir demo ↗</button></article>`).join("")
    || '<p class="panel empty">Abre una ficha y elige «Guardar y abrir demo» para crear la primera.</p>';
}

function saveCompany(company) {
  const exists = companies.some(item => item.id === company.id);
  const updated = exists ? companies.map(item => item.id === company.id ? company : item) : [...companies, company];
  try {
    localStorage.setItem(storageKey, JSON.stringify(updated));
  } catch {
    return false;
  }
  companies = updated;
  render();
  return true;
}

function fields(form) {
  return Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
}

function fill(form, values) {
  for (const field of form.elements) {
    if (field.name) field.value = values[field.name] ?? "";
  }
}

function openRecord(id) {
  recordId = id;
  const company = companies.find(item => item.id === id);
  byId("record-title").textContent = company ? `Ficha · ${company.name}` : "Nuevo prospecto";
  byId("recordStatus").textContent = "";
  fill(recordForm, company || { stage: stages[0] });
  record.showModal();
}

function openDemo(company) {
  demoId = company.id;
  byId("editor-title").textContent = `Demo · ${company.name}`;
  byId("demoStatus").textContent = "";
  fill(demoForm, company.demo || initialDemo(company, suggestTemplate(company.sector)));
  refreshPreview();
  editor.showModal();
}

function refreshPreview() {
  const company = companies.find(item => item.id === demoId);
  demoForm.elements.template.dataset.activeTemplate = demoForm.elements.template.value;
  byId("preview").srcdoc = demoHtml(company, fields(demoForm));
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.view) showView(button.dataset.view);
  if (button.dataset.record) openRecord(button.dataset.record);
  if (button.dataset.demo) openDemo(companies.find(item => item.id === button.dataset.demo));
  if (button.classList.contains("close")) button.closest("dialog").close();
});

byId("back").onclick = () => showView("prospectos");
byId("add").onclick = () => openRecord();
byId("find").onclick = () => byId("finder").showModal();
byId("search").oninput = render;
byId("stageFilter").onchange = render;

byId("findForm").onsubmit = event => {
  event.preventDefault();
  const { sector, city } = fields(event.currentTarget);
  if (!sector || !city) return;
  window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${sector} en ${city}`)}`, "_blank", "noopener,noreferrer");
};

recordForm.onsubmit = event => {
  event.preventDefault();
  const previous = companies.find(item => item.id === recordId);
  const data = fields(recordForm);
  const status = byId("recordStatus");
  if (!data.name || (data.source && !validUrl(data.source))) {
    status.textContent = "Escribe un nombre y, si incluyes una fuente, usa un enlace HTTP o HTTPS.";
    return;
  }
  const company = { ...previous, ...data, id: previous?.id || crypto.randomUUID() };
  if (!saveCompany(company)) {
    status.textContent = "No se pudo guardar. Revisa si el navegador permite el almacenamiento local.";
    return;
  }
  record.close();
  if (event.submitter?.value === "demo") openDemo(company);
  notice.textContent = `Ficha guardada para ${company.name}.`;
};

byId("makeDraft").onclick = () => {
  const { name, opportunity, draft } = fields(recordForm);
  const status = byId("recordStatus");
  if (!name || draft) {
    status.textContent = draft ? "El campo ya tiene un borrador. Vacíalo para generar otro." : "Escribe el nombre de la empresa primero.";
    return;
  }
  const observation = opportunity ? `Tengo una idea para su página web que me gustaría comentarles: ${opportunity}` : "Me gustaría conversar sobre una página web para su negocio.";
  recordForm.elements.draft.value = `Hola, equipo de ${name}.\n\n${observation}\n\n¿Les interesaría ver una propuesta breve de cómo podría quedar?\n\nSaludos.`;
  status.textContent = "Borrador preparado. Revísalo antes de enviarlo.";
};

byId("copyDraft").onclick = async () => {
  const { draft } = fields(recordForm);
  const status = byId("recordStatus");
  if (!draft) {
    status.textContent = "Prepara o escribe un borrador primero.";
    return;
  }
  try {
    await navigator.clipboard.writeText(draft);
    status.textContent = "Borrador copiado.";
  } catch {
    recordForm.elements.draft.select();
    status.textContent = "Texto seleccionado. Usa Ctrl+C para copiarlo.";
  }
};

demoForm.onchange = event => {
  const company = companies.find(item => item.id === demoId);
  if (event.target.name === "template") {
    const selected = event.target.value;
    const oldMarkup = byId("preview").srcdoc;
    if (oldMarkup && !window.confirm("¿Cargar los textos y la imagen de la plantilla seleccionada?")) {
      event.target.value = event.target.dataset.activeTemplate;
      return;
    }
    fill(demoForm, { ...initialDemo(company, selected), link: demoForm.elements.link.value });
  }
  refreshPreview();
};

demoForm.addEventListener("input", event => {
  if (event.target.name !== "template") refreshPreview();
});

function validatedDemo() {
  if (!demoForm.reportValidity()) return null;
  const demo = fields(demoForm);
  if (!demo.headline || !demo.section || (demo.image && !validUrl(demo.image))
    || (demo.link && !validUrl(demo.link, ["https:", "http:", "mailto:", "tel:"]))) {
    byId("demoStatus").textContent = "Revisa el título, la sección y el formato de los enlaces.";
    return null;
  }
  return demo;
}

demoForm.onsubmit = event => {
  event.preventDefault();
  const demo = validatedDemo();
  if (!demo) return;
  const company = companies.find(item => item.id === demoId);
  const stage = stages.indexOf(company.stage) < stages.indexOf("Demo") ? "Demo" : company.stage;
  const saved = saveCompany({ ...company, demo, stage });
  byId("demoStatus").textContent = saved ? "Demo guardada en la oficina." : "El navegador no pudo guardar la demo.";
};

byId("download").onclick = () => {
  const demo = validatedDemo();
  if (!demo) return;
  const company = companies.find(item => item.id === demoId);
  const blob = new Blob([demoHtml(company, demo)], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const slug = company.name.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  link.download = `${slug || "empresa"}-demo.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

render();
