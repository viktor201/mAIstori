import { T } from "./i18n.js";
import { esc } from "./util.js";
import { STATIC, getInstitutions, getInstitution, makePlan } from "./api.js";
import { drawFloor, routeThrough, pickEntrance, floorsInRoute, doorOf } from "./indoor.js";
import { appReady, getLang, setLang, onLangChange, applyI18n, go, siteStore } from "./site.js";
import { voiceSupport, speak, stopSpeaking, listen, chooseVoice, voicesFor, onVoicesChanged } from "./voice.js";
import { createMapLayout } from "./layout.js";

// Апликацијата се стартува дури кога корисникот ќе ја отвори (копче „Започни“ или /app).
const leafletOk = await appReady;

const $ = (s) => document.querySelector(s);
const store = siteStore;

const S = {
  lang: getLang(),
  prefs: store.get("prefs", { step_free: false, large_text: false, senior: false }),
  voice: { on: false, rate: 1, names: {}, ...store.get("voice", {}) },
  cat: "all", places: [], inst: null, place: null, me: null,
  plan: null, source: null, history: [], route: [], stops: [], floor: 0, found: null, view: "map",
  lastAsk: "",
};
const t = () => T[S.lang];
const nameOf = (p) => p.name[S.lang] || p.name.mk;
const ICON = { hospital: "Б", health_center: "З", administration: "И" };
const icon = (id, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const isPhone = () => matchMedia("(max-width: 820px)").matches;

// ---------- мапа ----------
if (!leafletOk || !window.L) {
  // Без интернет / блокиран CDN: апликацијата работи и без мапа; јасна порака наместо празен екран.
  const stub = new Proxy(function () {}, { get: () => stub, apply: () => stub, construct: () => stub });
  window.L = stub;
  $("#mapFail").hidden = false;
}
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
  $("#locText").textContent = t().locSet;
  drawMeLine();
}
function drawMeLine() {
  if (meLine) { meLine.remove(); meLine = null; }
  if (S.me && S.place) {
    meLine = L.polyline([[S.me.lat, S.me.lng], S.place.coords], { color: "#2b59e0", weight: 4, dashArray: "8 10", opacity: 0.85 }).addTo(map);
  }
}
map.on("click", (e) => setMe(e.latlng.lat, e.latlng.lng));

// ---------- десктоп распоред: мапа што се шири ----------
const layout = createMapLayout({ shell: $(".shell"), stage: $(".stage"), map, store, onChange: renderMapCtl });
function renderMapCtl(st = layout.state()) {
  const tr = t();
  const tg = $("#mapToggle"), fs = $("#mapFull");
  tg.setAttribute("aria-pressed", String(st.wide));
  tg.setAttribute("aria-label", st.wide ? tr.mapCollapse : tr.mapExpand);
  tg.title = tg.getAttribute("aria-label");
  tg.classList.toggle("on", st.wide);
  fs.setAttribute("aria-pressed", String(st.full));
  fs.setAttribute("aria-label", st.full ? tr.exitFull : tr.fullscreen);
  fs.title = fs.getAttribute("aria-label");
  fs.classList.toggle("on", st.full);
  $("#railMap").setAttribute("aria-pressed", String(st.wide && S.view === "map"));
}
$("#mapToggle").addEventListener("click", () => layout.toggle());
$("#mapFull").addEventListener("click", () => layout.fullscreen());

// ---------- листа и пребарување ----------
function renderList() {
  const raw = $("#q").value.trim();
  const q = raw.toLowerCase();
  const items = S.places.filter((p) => (S.cat === "all" || p.type === S.cat)
    && (!q || [p.name.mk, p.name.sq, p.name.en, p.city].join(" ").toLowerCase().includes(q)));
  $("#list").innerHTML = items.length ? items.map((p) => `
    <li><button data-id="${esc(p.id)}">
      <span class="ico">${ICON[p.type] || "•"}</span>
      <span><b>${esc(nameOf(p))}</b><small>${esc(p.city || "")}</small></span>
      <span class="tag${p.indoor ? " live" : ""}">${p.indoor ? t().indoor : t().soon}</span>
    </button></li>`).join("")
    : `<li class="empty"><p>${esc(raw ? t().noResultsFor(raw) : t().noResults)}</p>
       ${raw || S.cat !== "all" ? `<button type="button" class="ghost" id="clearQ">${t().clear}</button>` : ""}</li>`;
}
$("#list").addEventListener("click", (e) => {
  if (e.target.closest("#clearQ")) { $("#q").value = ""; setCat("all"); $("#q").focus(); return; }
  const b = e.target.closest("button[data-id]");
  if (b) select(b.dataset.id);
});
$("#q").addEventListener("input", () => { showBrowse(); renderList(); });
function setCat(cat) {
  S.cat = cat;
  document.querySelectorAll("[data-cat]").forEach((x) => { x.classList.toggle("on", x.dataset.cat === cat); x.setAttribute("aria-pressed", String(x.dataset.cat === cat)); });
  renderList();
}
document.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => setCat(b.dataset.cat)));

function showBrowse() {
  $("#browse").hidden = false; $("#detail").hidden = true;
}
function backToList() {
  S.place = null; S.inst = null; resetPlan(); showBrowse(); drawMarkers(); drawMeLine();
  setView("map"); $("#tabIn").disabled = true; $("#railIn").disabled = true; map.flyTo([41.75, 21.6], 8);
}
$("#back").addEventListener("click", backToList);
$("#railList").addEventListener("click", () => { if (!$("#detail").hidden) backToList(); $("#q").focus(); });
$("#railMap").addEventListener("click", () => {
  if (S.view !== "map") { setView("map"); layout.expand({ pin: true }); } else layout.toggle();
});
$("#railIn").addEventListener("click", () => setView("in"));

// ---------- избор на институција ----------
async function select(id) {
  const p = S.places.find((x) => x.id === id);
  if (!p) return;
  S.place = p; S.inst = null; resetPlan();
  drawMarkers(); drawMeLine();
  map.flyTo(p.coords, 16, { duration: 0.8 });
  $("#browse").hidden = true; $("#detail").hidden = false;
  if (p.indoor) {
    S.inst = await getInstitution(id);
    S.floor = 0;
  }
  renderHead();
  $("#tabIn").disabled = !S.inst; $("#railIn").disabled = !S.inst;
  $("#ask").hidden = !S.inst;
  if (S.inst) { drawIndoor(); renderEmptyResult(); }
}

function renderHead() {
  const p = S.place;
  const tags = p.indoor
    ? `<span class="tag live">${t().indoor}</span>${p.data_status === "demo" ? ` <span class="tag demo">${t().demo}</span>` : ""}`
    : `<span class="tag">${t().soon}</span>`;
  $("#instHead").innerHTML = `
    <h2>${esc(nameOf(p))}</h2>
    <p class="muted">${esc(p.address || p.city || "")}</p>
    <p class="tags">${tags}</p>`;
  const ex = p.type === "administration" ? t().examplesAdmin : t().examples;
  $("#examples").innerHTML = ex.map((x) => `<button type="button" class="chip">${esc(x)}</button>`).join("");
}
// Пример: еден допир → веднаш бара пат.
$("#examples").addEventListener("click", (e) => {
  const b = e.target.closest(".chip");
  if (b) { $("#msg").value = b.textContent; $("#ask").requestSubmit(); }
});

// ---------- локација ----------
$("#locBtn").addEventListener("click", locate);
function locate() {
  if (!navigator.geolocation) { $("#locText").textContent = t().locFail; return; }
  navigator.geolocation.getCurrentPosition(
    (pos) => { setMe(pos.coords.latitude, pos.coords.longitude); map.flyTo([pos.coords.latitude, pos.coords.longitude], 14); layout.expand(); },
    () => { $("#locText").textContent = t().locFail; },
    { enableHighAccuracy: true, timeout: 10000 },
  );
}

// ---------- прашање до Патоказ ----------
const QUICK_SOS = /болк\w* во град|тешко диш|не можам да диш|крвав|свест|самоповред|самоубиств|chest pain|can'?t breathe|bleeding|unconscious|suicid|dhimbje.*gjoks|nuk marr frymë|gjakderdhje|vetëdij|vetëvras/i;

$("#ask").addEventListener("submit", (e) => {
  e.preventDefault();
  ask($("#msg").value.trim());
});

async function ask(message) {
  if (!message || !S.inst) return;
  S.lastAsk = message;
  stopReading();
  if (QUICK_SOS.test(message)) { renderSosBanner(); $("#result").scrollIntoView({ block: "start" }); } // веднаш, пред серверот
  else $("#result").innerHTML = `<div class="spinner" role="status"><i></i>${t().thinking}</div>`;
  $("#go").disabled = true;
  try {
    const data = await makePlan({
      message, history: S.history.slice(-10), institution_id: S.inst.id,
      location: S.me, preferences: { language: S.lang, ...S.prefs },
    });
    S.plan = data.plan; S.source = data.source;
    S.history.push({ role: "user", content: message }, { role: "assistant", content: JSON.stringify(data.plan) });
    $("#msg").value = "";
    if (S.plan.clarifying_questions.length) $("#msg").placeholder = S.plan.clarifying_questions[0];
    buildRoute();
    renderPlan();
    if (S.route.length) { S.floor = S.route.find((p) => S.stops.some((s) => s.id === p.id))?.floor ?? 0; setView("in"); }
    if (S.plan.emergency || isPhone()) $("#result").scrollIntoView({ block: "start" });
    if (S.voice.on) readAt(0);
  } catch (err) {
    $("#result").innerHTML = `<div class="banner note" role="alert"><p>${t().error}</p>
      <button type="button" class="ghost" data-retry>${icon("route")}${t().retry}</button></div>`;
    sayIfOn(t().error);
  } finally {
    $("#go").disabled = false;
  }
}

function renderSosBanner() {
  $("#result").innerHTML = `<div class="banner sos" role="alert"><p><b>${t().emergency}.</b> ${t().call}:</p>
    <p><a href="tel:194">194</a> &nbsp;·&nbsp; <a href="tel:112">112</a></p></div>`;
}

function renderEmptyResult() {
  $("#result").innerHTML = `<div class="empty-state">${icon("chat", "ic big")}<p>${esc(t().emptyResult)}</p>
    ${voiceSupport.stt ? `<p class="muted fs-sm">${esc(t().voiceHint)}</p>` : ""}</div>`;
}

function resetPlan() {
  stopReading();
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

const floorName = (f) => f === null || f === undefined ? "" : f === 0 ? t().ground : `${t().floor} ${f}`;

function renderPlan() {
  const p = S.plan, L_ = t();
  if (!p) return;
  const mins = p.total_estimate.minutes;
  const r = p.route_to_institution;
  const mode = { walk: "walking", bus: "transit", car: "driving" }[r?.mode] || "transit";
  const gmaps = S.place && `https://www.google.com/maps/dir/?api=1${S.me ? `&origin=${S.me.lat},${S.me.lng}` : ""}&destination=${S.place.coords[0]},${S.place.coords[1]}&travelmode=${mode}`;
  const status = (s) => s.open_now === true ? `<span class="pill open">${L_.openNow}</span>`
    : s.open_now === false ? `<span class="pill closed">${L_.closedNow}</span>` : "";

  let html = "";
  if (voiceSupport.tts) html += `<div class="readbar" role="group" aria-label="${esc(L_.read)}"></div>`;
  if (p.emergency) html += `<div class="banner sos" role="alert"><p><b>${L_.emergency}.</b> ${esc(p.summary)}</p><p><a href="tel:194">194</a> &nbsp;·&nbsp; <a href="tel:112">112</a></p></div>`;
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
      <li class="step" data-order="${s.order}" data-node="${esc(s.map_node_id || "")}" data-floor="${s.floor ?? ""}" tabindex="0">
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
  box.className = "result" + (S.prefs.senior ? " senior" : "");
  box.innerHTML = html;
  renderReadbar();
  markReading();
}

$("#result").addEventListener("click", async (e) => {
  if (e.target.closest("[data-retry]")) { if (S.lastAsk) ask(S.lastAsk); return; }
  const rb = e.target.closest("[data-rd]");
  if (rb) { readerAction(rb.dataset.rd); return; }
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

// ---------- читање на глас, чекор по чекор ----------
const reader = { idx: -1, items: [], playing: false };

function readerItems() {
  const p = S.plan, L_ = t();
  if (!p) return [];
  const items = [];
  items.push({ text: p.emergency ? `${L_.emergency}. ${p.summary} ${L_.call}: 194, 112.` : p.summary });
  if (p.clarifying_questions.length) items.push({ text: `${L_.questions}: ${p.clarifying_questions.join(" ")}` });
  if (p.pre_visit_checklist.length) items.push({ text: `${L_.checklist}: ${p.pre_visit_checklist.join(". ")}.` });
  const r = p.route_to_institution;
  if (r) items.push({ text: `${L_.howToGet}: ${L_[r.mode] || r.mode}, ${r.entrance}. ${r.instructions}` });
  for (const s of p.steps) {
    const parts = [`${L_.stepWord} ${s.order}. ${s.task}.`, `${s.room}${s.floor !== null && s.floor !== undefined ? `, ${floorName(s.floor)}` : ""}.`];
    if (s.documents_needed.length) parts.push(`${L_.docs}: ${s.documents_needed.join(", ")}.`);
    if (s.cost) parts.push(`${L_.cost}: ${s.cost}.`);
    items.push({ order: s.order, node: s.map_node_id, floor: s.floor, text: parts.join(" ") });
  }
  if (p.warnings.length) items.push({ text: `${L_.warnings}: ${p.warnings.join(" ")}` });
  return items;
}

let voiceWarned = "";
function warnVoice() {
  if (voiceWarned === S.lang) return;
  const c = chooseVoice(S.lang, S.voice.names[S.lang] || "");
  if (c.kind === "exact") return;
  voiceWarned = S.lang;
  showBar({ title: t().voiceGroup, note: c.kind === "none" ? t().voiceNone : t().voiceFallback(`${c.voice.name}, ${c.voice.lang}`), error: c.kind === "none" });
}
function readAt(i) {
  if (!S.plan) { sayIfOn(t().noPlanToRead, true); return; }
  if (i === 0) warnVoice();
  if (!reader.items.length || i === 0) reader.items = readerItems();
  if (i < 0) i = 0;
  if (i >= reader.items.length) { stopReading(); return; }
  reader.idx = i; reader.playing = true;
  const it = reader.items[i];
  // На чекор со соба: планот го покажува катот на тој чекор.
  if (it.node && S.inst && it.floor !== null && it.floor !== undefined) {
    S.floor = it.floor;
    if (S.view === "in") drawIndoor();
  }
  speak(it.text, {
    lang: S.lang, rate: S.voice.rate, voiceName: S.voice.names[S.lang] || "",
    onend: () => { if (reader.playing && reader.idx === i) readAt(i + 1); },
  });
  renderReadbar(); markReading();
}
function stopReading() {
  if (reader.idx === -1 && !reader.playing) return;
  reader.playing = false; reader.idx = -1;
  stopSpeaking();
  renderReadbar(); markReading();
}
function pauseReading() {
  reader.playing = false;
  stopSpeaking();
  renderReadbar();
}
function readerAction(a) {
  if (a === "play") readAt(reader.idx >= 0 ? reader.idx : 0);
  else if (a === "pause") pauseReading();
  else if (a === "stop") stopReading();
  else if (a === "next") readAt(reader.idx + 1);
  else if (a === "prev") readAt(Math.max(0, reader.idx - 1));
}
function renderReadbar() {
  const bar = document.querySelector("#result .readbar");
  if (!bar) return;
  const L_ = t(), active = reader.idx >= 0;
  const b = (act, ic, label, cls = "rd") => `<button type="button" class="${cls}" data-rd="${act}" aria-label="${esc(label)}" title="${esc(label)}">${icon(ic)}</button>`;
  bar.innerHTML = `
    <button type="button" class="rd main" data-rd="${reader.playing ? "pause" : "play"}">${icon(reader.playing ? "pause" : "volume")}<span>${reader.playing ? L_.pause : active ? L_.resume : L_.read}</span></button>
    ${active ? b("prev", "prev", L_.prev) + b("next", "next", L_.next) + b("stop", "stop", L_.stopRead) : ""}`;
  bar.classList.toggle("active", active);
}
function markReading() {
  const cur = reader.items[reader.idx];
  document.querySelectorAll("#result .step").forEach((el) => {
    const on = !!cur?.order && Number(el.dataset.order) === cur.order;
    el.classList.toggle("reading", on);
    if (on) { el.setAttribute("aria-current", "step"); el.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
    else el.removeAttribute("aria-current");
  });
  $("#result .summary")?.classList.toggle("reading", reader.idx === 0 && reader.playing);
}
function sayIfOn(text, force = false) {
  if ((S.voice.on || force) && text) speak(text, { lang: S.lang, rate: S.voice.rate, voiceName: S.voice.names[S.lang] || "" });
}

// ---------- внатрешен приказ ----------
function setView(v) {
  if (v === "in" && !S.inst) return;
  S.view = v;
  $("#map").hidden = v !== "map"; $("#indoor").hidden = v !== "in";
  $("#tabMap").classList.toggle("on", v === "map"); $("#tabIn").classList.toggle("on", v === "in");
  $("#tabMap").setAttribute("aria-selected", v === "map"); $("#tabIn").setAttribute("aria-selected", v === "in");
  $("#railIn").setAttribute("aria-pressed", String(v === "in"));
  if (v === "map") setTimeout(() => map.invalidateSize(), 0);
  else { drawIndoor(); layout.expand(); } // планот на зградата е употреба на мапата → се шири на десктоп
  renderMapCtl();
}
$("#tabMap").addEventListener("click", () => setView("map"));
$("#tabIn").addEventListener("click", () => setView("in"));

function drawIndoor() {
  if (!S.inst) return;
  const inRoute = floorsInRoute(S.route);
  $("#floors").innerHTML = [...S.inst.floors].reverse().map((f) => `
    <button data-f="${f.level}" class="${f.level === S.floor ? "on" : ""}${inRoute.has(f.level) ? " has" : ""}" aria-pressed="${f.level === S.floor}" title="${esc(f.name)}">${f.level === 0 ? (S.lang === "en" ? "G" : S.lang === "sq" ? "P" : "П") : f.level}</button>`).join("");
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
  layout.expand(); // пребарување на локација = употреба на мапата
  drawIndoor();
});

// ---------- говор во текст: команди и диктирање ----------
const COMMANDS = [
  ["mapExpand", /(зголеми|прошири|поголема|отвори)\s+(ја\s+)?(мапата|мапа|картата)|zmadho\s+hart|hart\S*\s+më\s+të\s+madhe|map\s+(bigger|larger)|(enlarge|expand|bigger)\s+(the\s+)?map/i],
  ["mapCollapse", /(намали|смали|собери|помала)\s+(ја\s+)?(мапата|мапа|картата)|zvog[eë]lo\s+hart|map\s+smaller|(shrink|collapse|smaller)\s+(the\s+)?map/i],
  ["full", /цел\s+екран|ekran\S*\s+t[eë]\s+plot|ekran\s+i\s+plot|full\s*screen/i],
  ["read", /^(прочитај|читај|кажи ги чекорите)|^lexo|^read/i],
  ["stop", /^(стоп|запри|доста|тишина|прекини)|^(ndalo|mjaft)|^(stop|quiet|silence)\b/i],
  ["next", /^(следн|следен|понатаму|продолжи)|^(tjetr|vazhdo)|^(next|continue)\b/i],
  ["prev", /^(претход|врати се)|^(i\s+mëparsh|prapa)|^previous/i],
  ["home", /^(почетна|почетна страница|оди на почетна)$|^(faqja e parë|fillimi)$|^(home|home page|go home)$/i],
  ["list", /^(сите места|листа|назад)$|^(të gjitha vendet|kthehu|lista)$|^(all places|back|list)$/i],
  ["inside", /^(внатре|внатрешен план|план на зградата|покажи внатре)$|^(brenda|plani i brendshëm)$|^(inside|indoor plan|show inside)$/i],
  ["map", /^(мапа|мапата|покажи (ја )?мапата)$|^(harta|trego hartën)$|^(map|the map|show (the )?map)$/i],
  ["locate", /моја(та)? локација|каде сум|vendndodhja ime|ku jam|my location|where am i/i],
  ["floor", /^(кат|kati|floor)\s*(\d+|приземје|përdhes\S*|ground)$/i],
];
const SEARCH_CMD = /^(барај|најди|пребарај|kërko|gjej|search(?: for)?|find)\s+(.+)/i;
const ADMIN_RX = /лична|пасош|возачк|адрес|документ|уверени|мвр|letërnjoftim|pasaport|patent|adres|dokument|id card|passport|licen[cs]e|address|document/i;

function parseCommand(text) {
  const s = text.toLowerCase().replace(/[.,!?¿;:„“"”]+/g, " ").replace(/\s+/g, " ").trim();
  if (s.split(" ").length > 6) return null; // долг исказ = диктирање, не команда
  for (const [type, rx] of COMMANDS) {
    const m = s.match(rx);
    if (m) {
      if (type === "floor") {
        const v = m[2];
        return { type, arg: /^\d+$/.test(v) ? Number(v) : 0 };
      }
      return { type };
    }
  }
  const sm = s.match(SEARCH_CMD);
  if (sm) return { type: "search", arg: sm[2] };
  return null;
}

function runCommand(cmd) {
  const did = t().did;
  switch (cmd.type) {
    case "mapExpand":
      if (layout.desktop()) layout.expand({ pin: true });
      else { setView("map"); window.scrollTo({ top: 0 }); }
      return did.mapExpand;
    case "mapCollapse":
      if (layout.isFull()) layout.fullscreen(false);
      if (layout.desktop()) layout.collapse();
      else $("#side").scrollIntoView({ block: "start" });
      return did.mapCollapse;
    case "full": layout.fullscreen(true); return did.full;
    case "read": if (!S.plan) return t().noPlanToRead; readAt(0); return "";
    case "stop": stopReading(); return did.stop;
    case "next": readAt(reader.idx + 1); return "";
    case "prev": readAt(Math.max(0, reader.idx - 1)); return "";
    case "home": go("home"); return did.home;
    case "list": if (!$("#detail").hidden) backToList(); return did.list;
    case "inside": if (!S.inst) return t().pickFirst; setView("in"); return did.inside;
    case "map": setView("map"); return did.map;
    case "locate": locate(); return did.locate;
    case "floor":
      if (!S.inst || !S.inst.floors.some((f) => f.level === cmd.arg)) return t().pickFirst;
      S.floor = cmd.arg; setView("in"); return did.floor(cmd.arg === 0 ? t().ground : cmd.arg);
    case "search":
      showBrowseIfNeeded(); $("#q").value = cmd.arg; renderList();
      return `${t().searching} „${cmd.arg}“`;
  }
  return "";
}
function showBrowseIfNeeded() { if (!$("#detail").hidden) backToList(); }

let rec = null;
let pendingSend = null;

function micState(on) {
  for (const b of [$("#micBtn"), $("#askMic")]) {
    b.classList.toggle("listening", on);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? t().micStop : t().mic);
  }
}
function showBar({ title = "", text = "", note = "", listening = false, error = false, send = null } = {}) {
  const bar = $("#voiceBar");
  bar.hidden = false;
  bar.classList.toggle("listening", listening);
  bar.classList.toggle("error", error);
  $("#vbTitle").textContent = title;
  $("#vbText").textContent = text ? `„${text}“` : "";
  $("#vbText").hidden = !text;
  $("#vbNote").textContent = note;
  $("#vbNote").hidden = !note;
  pendingSend = send;
  $("#vbSend").hidden = !send;
  $("#vbAgain").hidden = listening || !voiceSupport.stt;
}
function hideBar() { $("#voiceBar").hidden = true; pendingSend = null; }

function startListening() {
  if (rec) { rec.stop(); return; }
  stopReading();
  if (!voiceSupport.stt) { showBar({ title: t().mic, note: t().micUnsupported, error: true }); return; }
  let note = "";
  showBar({ title: t().listening, listening: true, note: t().voiceHint });
  micState(true);
  rec = listen({
    lang: S.lang,
    onstart: ({ fallback }) => { if (fallback) { note = t().micLangFallback; $("#vbNote").textContent = note; $("#vbNote").hidden = false; } },
    oninterim: (txt) => { $("#vbText").hidden = false; $("#vbText").textContent = `„${txt}“`; },
    onresult: (txt, { fallback }) => handleSpeech(txt, fallback ? t().micLangFallback : ""),
    onerror: (code) => {
      const msg = { denied: t().micDenied, "no-device": t().micNoDevice, "no-speech": t().micNoSpeech, network: t().micNetwork, unsupported: t().micUnsupported }[code] || t().micError;
      showBar({ title: t().mic, note: msg, error: true });
      sayIfOn(msg);
    },
    onend: () => { rec = null; micState(false); $("#voiceBar").classList.remove("listening"); if (!$("#voiceBar").hidden) $("#vbAgain").hidden = false; },
  });
}
$("#micBtn").addEventListener("click", startListening);
$("#askMic").addEventListener("click", startListening);
$("#vbAgain").addEventListener("click", startListening);
$("#vbClose").addEventListener("click", () => { rec?.abort(); hideBar(); });
$("#vbSend").addEventListener("click", () => { const f = pendingSend; hideBar(); f?.(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#voiceBar").hidden) { rec?.abort(); hideBar(); } });

let barTimer = 0;
async function handleSpeech(text, extraNote = "") {
  clearTimeout(barTimer);
  const cmd = parseCommand(text);
  if (cmd) {
    const said = runCommand(cmd);
    showBar({ title: t().heard, text, note: [said, extraNote].filter(Boolean).join(" ") });
    if (said) sayIfOn(said);
    barTimer = setTimeout(() => { if (!rec && !pendingSend) hideBar(); }, 5000);
    return;
  }
  // Диктирање: текстот оди во полето, корисникот го проверува и праќа.
  if (!S.inst) {
    const low = text.toLowerCase();
    const place = S.places.find((p) => [p.name.mk, p.name.sq, p.name.en].some((n) => n && (n.toLowerCase().includes(low) || low.includes(n.toLowerCase()))));
    if (place) { await select(place.id); showBar({ title: t().heard, text, note: `${t().placeLabel}: ${nameOf(place)}` }); return; }
    // Без избрано место: го бираме најверојатното од барањето (документи → МВР, друго → болница).
    const indoor = S.places.filter((p) => p.indoor);
    const guess = (ADMIN_RX.test(text) ? indoor.find((p) => p.type === "administration") : indoor.find((p) => p.type !== "administration")) || indoor[0];
    if (!guess) { showBar({ title: t().heard, text, note: t().pickFirst, error: true }); return; }
    await select(guess.id);
  }
  if (!S.inst) { showBar({ title: t().heard, text, note: t().pickFirst, error: true }); return; }
  $("#msg").value = text;
  showBar({
    title: t().heard, text,
    note: [`${t().placeLabel}: ${nameOf(S.place)}.`, t().checkAndSend, extraNote].filter(Boolean).join(" "),
    send: () => $("#ask").requestSubmit(),
  });
  $("#vbSend").focus();
}

// ---------- поставки: пристапност, глас, тема ----------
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
  if (open) renderVoiceSettings();
});
document.addEventListener("click", (e) => { if (!e.target.closest(".prefs")) { $("#prefPanel").hidden = true; $("#prefBtn").setAttribute("aria-expanded", "false"); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#prefPanel").hidden) { $("#prefPanel").hidden = true; $("#prefBtn").setAttribute("aria-expanded", "false"); $("#prefBtn").focus(); } });

const saveVoice = () => store.set("voice", S.voice);
function renderVoiceSettings() {
  const L_ = t();
  $("#voiceOn").checked = S.voice.on;
  $("#voiceRate").value = S.voice.rate;
  $("#voiceRateOut").textContent = `${Number(S.voice.rate).toFixed(1)}×`;
  const note = $("#voiceNote");
  if (!voiceSupport.tts) {
    for (const id of ["#voiceOn", "#voiceRate", "#voiceSel", "#voiceTest"]) $(id).disabled = true;
    note.textContent = L_.voiceNoTts; note.hidden = false;
    return;
  }
  const { exact, fallback, all } = voicesFor(S.lang);
  const opt = (v) => `<option value="${esc(v.name)}">${esc(v.name)} (${esc(v.lang)})</option>`;
  let html = `<option value="">${esc(L_.voiceAuto)}</option>`;
  if (exact.length) html += `<optgroup label="${esc(S.lang.toUpperCase())}">${exact.map(opt).join("")}</optgroup>`;
  if (fallback.length) html += `<optgroup label="${esc(L_.voiceGroup)} +">${fallback.map(opt).join("")}</optgroup>`;
  if (!exact.length && !fallback.length) html += all.map(opt).join("");
  $("#voiceSel").innerHTML = html;
  $("#voiceSel").value = S.voice.names[S.lang] || "";
  const chosen = chooseVoice(S.lang, S.voice.names[S.lang] || "");
  if (chosen.kind === "fallback" || chosen.kind === "chosen") { note.textContent = L_.voiceFallback(`${chosen.voice.name}, ${chosen.voice.lang}`); note.hidden = false; }
  else if (chosen.kind === "none") {
    note.innerHTML = `${esc(L_.voiceNone)}${S.lang !== "en" ? ` <button type="button" class="linkbtn" data-switch-lang="en">${esc(L_.switchEn)}</button>` : ""}`;
    note.hidden = false;
  }
  else note.hidden = true;
}
$("#voiceNote").addEventListener("click", (e) => { const b = e.target.closest("[data-switch-lang]"); if (b) setLang(b.dataset.switchLang); });
$("#voiceOn").addEventListener("change", (e) => { S.voice.on = e.target.checked; saveVoice(); if (!S.voice.on) stopReading(); });
$("#voiceRate").addEventListener("input", (e) => { S.voice.rate = Number(e.target.value); $("#voiceRateOut").textContent = `${S.voice.rate.toFixed(1)}×`; saveVoice(); });
$("#voiceSel").addEventListener("change", (e) => { S.voice.names = { ...S.voice.names, [S.lang]: e.target.value }; saveVoice(); renderVoiceSettings(); });
$("#voiceTest").addEventListener("click", () => speak(t().voiceTestText, { lang: S.lang, rate: S.voice.rate, voiceName: S.voice.names[S.lang] || "" }));
onVoicesChanged(() => { if (!$("#prefPanel").hidden) renderVoiceSettings(); });

// ---------- јазик ----------
function applyLang() {
  S.lang = getLang();
  applyI18n();
  stopReading();
  renderList();
  if (S.place) renderHead();
  if (S.plan) renderPlan(); else if (S.inst) renderEmptyResult();
  if (S.inst) drawIndoor();
  renderMapCtl();
  micState(!!rec);
  if (!$("#prefPanel").hidden) renderVoiceSettings();
  if (!S.plan) $("#msg").placeholder = t().askPh;
}
onLangChange(applyLang);

// Назад на почетната: читањето и слушањето застануваат.
window.addEventListener("patokaz:view", (e) => {
  if (e.detail !== "app") { stopReading(); rec?.abort(); hideBar(); if (layout.isFull()) layout.fullscreen(false); }
  else setTimeout(() => map.invalidateSize(), 0);
});

// ---------- старт ----------
{
  applyPrefs();
  applyLang();
  document.documentElement.classList.toggle("static", STATIC);
  $("#list").innerHTML = `<li class="spinner" role="status"><i></i></li>`;
  try {
    const data = await getInstitutions();
    S.places = [...data.institutions, ...data.pins.map((p) => ({ ...p, indoor: false }))];
    renderList();
    drawMarkers();
  } catch {
    $("#list").innerHTML = `<li class="empty"><p>${esc(t().error)}</p><button type="button" class="ghost" onclick="location.reload()">${esc(t().retry)}</button></li>`;
  }
  setTimeout(() => map.invalidateSize(), 0);
}
