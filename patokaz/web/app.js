import { T } from "./i18n.js";
import { drawFloor, routeThrough, pickEntrance, floorsInRoute, doorOf } from "./indoor.js";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("patokaz:" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("patokaz:" + k, JSON.stringify(v)); } catch {} },
};

const S = {
  lang: store.get("lang", "mk"),
  prefs: store.get("prefs", { step_free: false, large_text: false, senior: false }),
  cat: "all", places: [], inst: null, place: null, me: null,
  plan: null, source: null, history: [], route: [], stops: [], floor: 0, found: null, view: "map",
};
const t = () => T[S.lang];
const nameOf = (p) => p.name[S.lang] || p.name.mk;
const ICON = { hospital: "Б", health_center: "З", administration: "И" };

// ---------- мапа ----------
const map = L.map("map", { zoomControl: false }).setView([41.75, 21.6], 8);
L.control.zoom({ position: "bottomright" }).addTo(map);
const dark = () => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
// OpenStreetMap плочки. За продукција со поголем сообраќај користете свој провајдер (види README).
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, className: "osm",
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
const setTiles = () => document.getElementById("map").classList.toggle("dark", dark());
setTiles();
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", setTiles);
new MutationObserver(setTiles).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

const markers = new Map();
let meMarker = null, meLine = null;
const pinIcon = (p, sel) => L.divIcon({
  className: "", iconSize: [34, 34], iconAnchor: [4, 34], popupAnchor: [13, -30],
  html: `<div class="pin${p.indoor ? "" : " soon"}${sel ? " sel" : ""}"><i>${ICON[p.type] || "•"}</i></div>`,
});

function drawMarkers() {
  markers.forEach((m) => m.remove());
  markers.clear();
  for (const p of S.places) {
    const m = L.marker(p.coords, { icon: pinIcon(p, S.place?.id === p.id), title: nameOf(p) }).addTo(map);
    m.on("click", () => select(p.id));
    markers.set(p.id, m);
  }
}

function setMe(lat, lng) {
  S.me = { lat, lng };
  if (meMarker) meMarker.setLatLng([lat, lng]);
  else meMarker = L.marker([lat, lng], { icon: L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }), title: t().you, zIndexOffset: 1000 }).addTo(map);
  $("#locText").textContent = `${t().locSet} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  drawMeLine();
}
function drawMeLine() {
  if (meLine) { meLine.remove(); meLine = null; }
  if (S.me && S.place) {
    meLine = L.polyline([[S.me.lat, S.me.lng], S.place.coords], { color: "#14171c", weight: 4, dashArray: "8 10", opacity: 0.8 }).addTo(map);
  }
}
map.on("click", (e) => setMe(e.latlng.lat, e.latlng.lng));

// ---------- листа и пребарување ----------
function renderList() {
  const q = $("#q").value.trim().toLowerCase();
  const items = S.places.filter((p) => (S.cat === "all" || p.type === S.cat)
    && (!q || [p.name.mk, p.name.sq, p.name.en, p.city].join(" ").toLowerCase().includes(q)));
  $("#list").innerHTML = items.length ? items.map((p) => `
    <li><button data-id="${esc(p.id)}">
      <span class="ico">${ICON[p.type] || "•"}</span>
      <span><b>${esc(nameOf(p))}</b><small>${esc(p.city || "")}</small></span>
      <span class="tag${p.indoor ? " live" : ""}">${p.indoor ? t().indoor : t().soon}</span>
    </button></li>`).join("") : `<li class="muted">${t().noResults}</li>`;
}
$("#list").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) select(b.dataset.id); });
$("#q").addEventListener("input", () => { showBrowse(); renderList(); });
document.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
  S.cat = b.dataset.cat;
  document.querySelectorAll("[data-cat]").forEach((x) => x.classList.toggle("on", x === b));
  renderList();
}));

function showBrowse() {
  $("#browse").hidden = false; $("#detail").hidden = true;
}
$("#back").addEventListener("click", () => {
  S.place = null; S.inst = null; resetPlan(); showBrowse(); drawMarkers(); drawMeLine();
  setView("map"); $("#tabIn").disabled = true; map.flyTo([41.75, 21.6], 8);
});

// ---------- избор на институција ----------
async function select(id) {
  const p = S.places.find((x) => x.id === id);
  if (!p) return;
  S.place = p; S.inst = null; resetPlan();
  drawMarkers(); drawMeLine();
  map.flyTo(p.coords, 16, { duration: 0.8 });
  $("#browse").hidden = true; $("#detail").hidden = false;
  if (p.indoor) {
    const r = await fetch(`/api/institutions/${encodeURIComponent(id)}`);
    S.inst = await r.json();
    S.floor = 0;
  }
  renderHead();
  $("#tabIn").disabled = !S.inst;
  $("#ask").hidden = !S.inst;
  if (S.inst) drawIndoor();
}

function renderHead() {
  const p = S.place, i = S.inst;
  const tags = p.indoor
    ? `<span class="tag live">${t().indoor}</span>${p.data_status === "demo" ? ` <span class="tag demo">${t().demo}</span>` : ""}`
    : `<span class="tag">${t().soon}</span>`;
  $("#instHead").innerHTML = `
    <h2>${esc(nameOf(p))}</h2>
    <p class="muted">${esc(p.address || p.city || "")}</p>
    <p>${tags} ${p.last_updated ? `<span class="muted">· ${t().updated} ${esc(p.last_updated)}</span>` : ""}</p>
    ${i ? `<p class="muted">${t().services}: ${esc(i.services.map((s) => s.name).join(" · "))}</p>
           <button class="ghost" id="seeIn">${t().openIndoor}</button>` : ""}`;
  $("#seeIn")?.addEventListener("click", () => setView("in"));
  const ex = p.type === "administration" ? t().examplesAdmin : t().examples;
  $("#examples").innerHTML = ex.map((x) => `<button type="button" class="chip">${esc(x)}</button>`).join("");
}
$("#examples").addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (b) { $("#msg").value = b.textContent; $("#msg").focus(); }
});

// ---------- локација ----------
$("#locBtn").addEventListener("click", () => {
  if (!navigator.geolocation) { $("#locText").textContent = t().locFail; return; }
  navigator.geolocation.getCurrentPosition(
    (pos) => { setMe(pos.coords.latitude, pos.coords.longitude); map.flyTo([pos.coords.latitude, pos.coords.longitude], 14); },
    () => { $("#locText").textContent = t().locFail; },
    { enableHighAccuracy: true, timeout: 10000 },
  );
});

// ---------- прашање до Патоказ ----------
const QUICK_SOS = /болк\w* во град|тешко диш|не можам да диш|крвав|свест|самоповред|самоубиств|chest pain|can'?t breathe|bleeding|unconscious|suicid|dhimbje.*gjoks|nuk marr frymë|gjakderdhje|vetëdij|vetëvras/i;

$("#ask").addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = $("#msg").value.trim();
  if (!message || !S.inst) return;
  if (QUICK_SOS.test(message)) { renderSosBanner(); $("#result").scrollIntoView({ block: "start" }); } // веднаш, пред серверот
  else $("#result").innerHTML = `<div class="spinner"><i></i>${t().thinking}</div>`;
  $("#go").disabled = true;
  try {
    const r = await fetch("/api/plan", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message, history: S.history.slice(-10), institution_id: S.inst.id,
        location: S.me, preferences: { language: S.lang, ...S.prefs },
      }),
    });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    S.plan = data.plan; S.source = data.source;
    S.history.push({ role: "user", content: message }, { role: "assistant", content: JSON.stringify(data.plan) });
    $("#msg").value = "";
    if (S.plan.clarifying_questions.length) $("#msg").placeholder = S.plan.clarifying_questions[0];
    buildRoute();
    renderPlan();
    if (S.route.length) { S.floor = S.route.find((p) => S.stops.some((s) => s.id === p.id))?.floor ?? 0; setView("in"); }
    if (S.plan.emergency || matchMedia("(max-width: 820px)").matches) $("#result").scrollIntoView({ block: "start" });
  } catch (err) {
    $("#result").innerHTML = `<p class="banner note">${t().error}</p>`;
  } finally {
    $("#go").disabled = false;
  }
});

function renderSosBanner() {
  $("#result").innerHTML = `<div class="banner sos"><p><b>${t().emergency}.</b> ${t().call}:</p>
    <p><a href="tel:194">194</a> &nbsp;·&nbsp; <a href="tel:112">112</a></p></div>`;
}

function resetPlan() {
  S.plan = null; S.history = []; S.route = []; S.stops = []; S.found = null;
  $("#result").innerHTML = ""; $("#msg").value = ""; $("#msg").placeholder = t().askPh;
}

function buildRoute() {
  S.route = []; S.stops = [];
  if (!S.inst || !S.plan) return;
  const steps = S.plan.steps.filter((s) => s.map_node_id);
  S.stops = steps.map((s) => ({ id: s.map_node_id, n: s.order }));
  if (!steps.length) return;
  const firstRoom = S.inst.floors.flatMap((f) => f.rooms.map((r) => ({ r, level: f.level }))).find((x) => x.r.id === steps[0].map_node_id);
  const first = firstRoom ? (firstRoom.level === 0 ? doorOf(firstRoom.r) : { x: 165 }) : null;
  const ent = pickEntrance(S.inst, S.plan.route_to_institution?.entrance, S.prefs.step_free, first);
  S.route = routeThrough(S.inst, ent.id, S.stops.map((s) => s.id), S.prefs.step_free);
}

function renderPlan() {
  const p = S.plan, L_ = t();
  if (!p) return;
  const mins = p.total_estimate.minutes;
  const r = p.route_to_institution;
  const mode = { walk: "walking", bus: "transit", car: "driving" }[r?.mode] || "transit";
  const gmaps = S.place && `https://www.google.com/maps/dir/?api=1${S.me ? `&origin=${S.me.lat},${S.me.lng}` : ""}&destination=${S.place.coords[0]},${S.place.coords[1]}&travelmode=${mode}`;
  const status = (s) => s.open_now === true ? `<span class="pill open">${L_.openNow}</span>`
    : s.open_now === false ? `<span class="pill closed">${L_.closedNow}</span>` : "";
  const floorName = (f) => f === null || f === undefined ? "" : f === 0 ? L_.ground : `${L_.floor} ${f}`;

  let html = "";
  if (p.emergency) html += `<div class="banner sos"><p><b>${L_.emergency}.</b> ${esc(p.summary)}</p><p><a href="tel:194">194</a> &nbsp;·&nbsp; <a href="tel:112">112</a></p></div>`;
  else html += `<p class="summary">${esc(p.summary)}</p>`;

  if (p.clarifying_questions.length) {
    html += `<h3>${L_.questions}</h3><ul class="qs">${p.clarifying_questions.map((q) => `<li><button type="button" data-q="${esc(q)}">${esc(q)}</button></li>`).join("")}</ul>`;
  }
  if (!p.emergency && (p.steps.length || mins)) {
    html += `<div class="facts">
      <div class="fact"><b>${mins ? `${mins} ${L_.min}` : "—"}</b><span>${mins ? (p.total_estimate.confidence === "low" ? L_.estimate : L_.estimateOk) : L_.noEstimate}</span></div>
      <div class="fact"><b>${p.steps.length}</b><span>${L_.steps.toLowerCase()}</span></div>
    </div>`;
  }
  if (p.pre_visit_checklist.length) {
    html += `<h3>${L_.checklist}</h3><ul class="check">${p.pre_visit_checklist.map((c, i) => `<li><label><input type="checkbox" id="chk${i}"><span>${esc(c)}</span></label></li>`).join("")}</ul>
      <button type="button" class="ghost copy" id="copyList">${L_.copy}</button>`;
  }
  if (r) {
    html += `<h3>${L_.howToGet}</h3><p><b>${esc(L_[r.mode] || r.mode)}</b> · ${esc(r.entrance)}<br>${esc(r.instructions)}</p>
      ${gmaps ? `<p><a href="${esc(gmaps)}" target="_blank" rel="noopener">${L_.directions} ↗</a></p>` : ""}`;
  }
  if (p.steps.length) {
    html += `<h3>${L_.steps}</h3><ol class="steps">${p.steps.map((s) => `
      <li class="step" data-node="${esc(s.map_node_id || "")}" data-floor="${s.floor ?? ""}" tabindex="0">
        <span class="num">${s.order}</span>
        <div>
          <b>${esc(s.task)}</b>
          <span class="where">${esc(s.room)}</span>${s.floor !== null && s.floor !== undefined ? ` <span class="muted">· ${esc(floorName(s.floor))}</span>` : ""}
          <div class="meta">${status(s)}
            ${s.step_estimate_minutes ? `<span class="pill extra">~${s.step_estimate_minutes} ${L_.min}</span>` : ""}
            ${s.step_free_route && S.prefs.step_free ? `<span class="pill">${L_.stepFreeOk}</span>` : ""}
            ${s.needs_verification ? `<span class="pill verify">${L_.verify}</span>` : ""}</div>
          ${s.documents_needed.length ? `<ul class="docs">${s.documents_needed.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
          ${s.cost || s.where_to_pay || s.processing_time ? `<p class="planb">${s.cost ? `<b>${L_.cost}:</b> ${esc(s.cost)} ` : ""}${s.where_to_pay ? `<b>${L_.pay}:</b> ${esc(s.where_to_pay)} ` : ""}${s.processing_time ? `<b>${L_.processing}:</b> ${esc(s.processing_time)}` : ""}</p>` : ""}
          ${s.plan_b ? `<p class="planb"><b>${L_.planB}:</b> ${esc(s.plan_b)}</p>` : ""}
        </div>
      </li>`).join("")}</ol>`;
  }
  if (p.warnings.length) html += `<h3>${L_.warnings}</h3><ul class="warn">${p.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>`;
  const src = { claude: L_.srcClaude, local: L_.srcLocal, safety: L_.srcSafety }[S.source] || "";
  html += `<p class="src">${esc(src)}${p.last_updated ? ` · ${L_.updated} ${esc(p.last_updated)}` : ""}</p>`;

  const box = $("#result");
  box.className = S.prefs.senior ? "senior" : "";
  box.innerHTML = html;
}

$("#result").addEventListener("click", async (e) => {
  const q = e.target.closest("[data-q]");
  if (q) { $("#msg").placeholder = q.dataset.q; $("#msg").focus(); return; }
  if (e.target.id === "copyList") {
    try {
      await navigator.clipboard.writeText(S.plan.pre_visit_checklist.map((c) => "☐ " + c).join("\n"));
      e.target.textContent = t().copied;
    } catch {}
    return;
  }
  const step = e.target.closest(".step");
  if (step && step.dataset.node) { S.found = null; S.floor = Number(step.dataset.floor) || 0; setView("in"); }
});
$("#result").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("step")) e.target.click(); });

// ---------- внатрешен приказ ----------
function setView(v) {
  if (v === "in" && !S.inst) return;
  S.view = v;
  $("#map").hidden = v !== "map"; $("#indoor").hidden = v !== "in";
  $("#tabMap").classList.toggle("on", v === "map"); $("#tabIn").classList.toggle("on", v === "in");
  $("#tabMap").setAttribute("aria-selected", v === "map"); $("#tabIn").setAttribute("aria-selected", v === "in");
  if (v === "map") setTimeout(() => map.invalidateSize(), 0); else drawIndoor();
}
$("#tabMap").addEventListener("click", () => setView("map"));
$("#tabIn").addEventListener("click", () => setView("in"));

function drawIndoor() {
  if (!S.inst) return;
  const inRoute = floorsInRoute(S.route);
  $("#floors").innerHTML = [...S.inst.floors].reverse().map((f) => `
    <button data-f="${f.level}" class="${f.level === S.floor ? "on" : ""}${inRoute.has(f.level) ? " has" : ""}" title="${esc(f.name)}">${f.level === 0 ? (S.lang === "en" ? "G" : S.lang === "sq" ? "P" : "П") : f.level}</button>`).join("");
  drawFloor($("#plan"), S.inst, S.floor, { route: S.route, stops: S.stops, found: S.found, stepFree: S.prefs.step_free, t: t() });
  $("#plan").setAttribute("aria-label", `${t().indoor}: ${S.inst.floors.find((f) => f.level === S.floor).name}`);
}
$("#floors").addEventListener("click", (e) => {
  const b = e.target.closest("[data-f]");
  if (b) { S.floor = Number(b.dataset.f); $("#roomInfo").hidden = true; drawIndoor(); }
});

function showRoom(id) {
  const f = S.inst.floors.find((x) => x.rooms.some((r) => r.id === id));
  const r = f.rooms.find((x) => x.id === id);
  $("#roomInfo").hidden = false;
  $("#roomInfo").innerHTML = `<b>${esc(r.name)}</b><span class="muted">${esc(f.name)}</span>
    ${r.hours_text && r.hours_text !== "нема податок" ? `<p>${t().hours}: ${esc(r.hours_text)}<br><b>${esc(r.status?.text || "")}</b></p>` : ""}`;
}
$("#plan").addEventListener("click", (e) => { const g = e.target.closest(".room"); if (g) showRoom(g.dataset.id); });
$("#plan").addEventListener("keydown", (e) => { if (e.key === "Enter") { const g = e.target.closest(".room"); if (g) showRoom(g.dataset.id); } });

$("#roomQ").addEventListener("input", () => {
  const q = $("#roomQ").value.trim().toLowerCase();
  S.found = null;
  if (q.length > 1 && S.inst) {
    for (const f of S.inst.floors) {
      const r = f.rooms.find((x) => x.name.toLowerCase().includes(q));
      if (r) { S.found = r.id; S.floor = f.level; showRoom(r.id); break; }
    }
  }
  drawIndoor();
});

// ---------- поставки и јазик ----------
function applyPrefs() {
  document.documentElement.classList.toggle("large", S.prefs.large_text || S.prefs.senior);
  $("#stepFree").checked = S.prefs.step_free; $("#largeText").checked = S.prefs.large_text; $("#senior").checked = S.prefs.senior;
}
for (const [id, key] of [["stepFree", "step_free"], ["largeText", "large_text"], ["senior", "senior"]]) {
  $("#" + id).addEventListener("change", (e) => {
    S.prefs[key] = e.target.checked; store.set("prefs", S.prefs); applyPrefs();
    if (S.plan) { buildRoute(); renderPlan(); }
    if (S.inst) drawIndoor();
  });
}
$("#prefBtn").addEventListener("click", () => {
  const open = $("#prefPanel").hidden;
  $("#prefPanel").hidden = !open; $("#prefBtn").setAttribute("aria-expanded", open);
});
document.addEventListener("click", (e) => { if (!e.target.closest(".prefs")) { $("#prefPanel").hidden = true; $("#prefBtn").setAttribute("aria-expanded", "false"); } });

function applyLang() {
  document.documentElement.lang = S.lang;
  $("#lang").value = S.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { const v = t()[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t()[el.dataset.i18nPh]; });
  renderList();
  if (S.place) renderHead();
  if (S.plan) renderPlan();
  if (S.inst) drawIndoor();
}
$("#lang").addEventListener("change", (e) => { S.lang = e.target.value; store.set("lang", S.lang); applyLang(); });

// ---------- старт ----------
{
  applyPrefs();
  applyLang();
  const r = await fetch("/api/institutions");
  const data = await r.json();
  S.places = [...data.institutions, ...data.pins.map((p) => ({ ...p, indoor: false }))];
  renderList();
  drawMarkers();
}
