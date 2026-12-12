// Веб-страницата: почетна страница ↔ апликација (рута /app), јазик, тема,
// мрзливо вчитување на Leaflet (само кога ќе се отвори апликацијата) и анимации на почетната.
import { T } from "./i18n.js";
import { voiceSupport, speak, stopSpeaking } from "./voice.js";

const siteHtml = document.documentElement;
export const siteStore = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("patokaz:" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("patokaz:" + k, JSON.stringify(v)); } catch {} },
};

// Со сервер: вистинска рута /app. Без сервер (patokaz.html, file://): #app.
const siteUsePaths = location.protocol.startsWith("http") && !window.PATOKAZ_DATA;
const siteBase = () => location.pathname.replace(/app\/?$/, "").replace(/[^/]*$/, "");
export const isAppRoute = () => location.hash === "#app" || (siteUsePaths && /\/app\/?$/.test(location.pathname));

// ---------- јазик ----------
let siteLang = siteStore.get("lang", "mk");
if (!T[siteLang]) siteLang = "mk";
const siteLangCbs = [];
export const getLang = () => siteLang;
export function onLangChange(cb) { siteLangCbs.push(cb); }
export function setLang(l) {
  if (!T[l] || l === siteLang) return;
  siteLang = l; siteStore.set("lang", l);
  applyI18n();
  siteLangCbs.forEach((cb) => cb(l));
}
export function applyI18n() {
  const tr = T[siteLang];
  siteHtml.lang = siteLang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { const v = tr[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = tr[el.dataset.i18nPh]; });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", tr[el.dataset.i18nAria]); });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = tr[el.dataset.i18nTitle]; });
  document.querySelectorAll("select.js-lang").forEach((s) => { s.value = siteLang; });
  document.title = isAppRoute() ? tr.appTitle : tr.docTitle;
}
document.addEventListener("change", (e) => { if (e.target.matches("select.js-lang")) setLang(e.target.value); });

// ---------- тема ----------
const siteDarkMq = matchMedia("(prefers-color-scheme: dark)");
export const getTheme = () => siteStore.get("theme", "auto");
export const isDark = () => siteHtml.dataset.theme === "dark" || (!siteHtml.dataset.theme && siteDarkMq.matches);
export function setTheme(mode) { siteStore.set("theme", mode); applyTheme(); }
function applyTheme() {
  const m = getTheme();
  if (m === "light" || m === "dark") siteHtml.dataset.theme = m; else delete siteHtml.dataset.theme;
  const dark = isDark();
  document.querySelectorAll(".js-theme").forEach((b) => b.setAttribute("aria-pressed", String(dark)));
  document.querySelectorAll("select.js-theme-sel").forEach((s) => { s.value = m; });
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0f1218" : "#ffffff");
}
siteDarkMq.addEventListener("change", applyTheme);
document.addEventListener("click", (e) => { if (e.target.closest(".js-theme")) setTheme(isDark() ? "light" : "dark"); });
document.addEventListener("change", (e) => { if (e.target.matches("select.js-theme-sel")) setTheme(e.target.value); });

// ---------- Leaflet: се вчитува само за апликацијата ----------
let siteLeaflet = null;
export function loadLeaflet() {
  if (window.L) return Promise.resolve(true);
  siteLeaflet ||= new Promise((resolve) => {
    const css = Object.assign(document.createElement("link"), {
      rel: "stylesheet", href: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
      integrity: "sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=", crossOrigin: "",
    });
    const js = Object.assign(document.createElement("script"), {
      src: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
      integrity: "sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=", crossOrigin: "",
    });
    js.onload = () => resolve(!!window.L);
    js.onerror = () => resolve(false);
    document.head.append(css, js);
  });
  return siteLeaflet;
}

// ---------- рутирање ----------
let siteAppResolve;
// Се исполнува кога корисникот прв пат ќе ја отвори апликацијата: true ако Leaflet се вчита.
export const appReady = new Promise((r) => { siteAppResolve = r; });
let siteAppStarted = false;

function siteRoute() {
  const app = isAppRoute();
  siteHtml.classList.toggle("is-app", app);
  siteHtml.classList.toggle("is-landing", !app);
  document.getElementById("landing").hidden = app;
  document.getElementById("appView").hidden = !app;
  document.title = app ? T[siteLang].appTitle : T[siteLang].docTitle;
  if (app && !siteAppStarted) { siteAppStarted = true; loadLeaflet().then(siteAppResolve); }
  if (!app) siteDemoStop();
  window.dispatchEvent(new CustomEvent("patokaz:view", { detail: app ? "app" : "home" }));
}

export function go(view) {
  if (view === "app") history.pushState(null, "", siteUsePaths ? siteBase() + "app" : "#app");
  else history.pushState(null, "", siteUsePaths ? siteBase() : location.pathname + location.search);
  siteRoute();
  window.scrollTo(0, 0);
  // фокус за читачи на екран и тастатура
  const target = view === "app" ? document.getElementById("appMain") : document.getElementById("heroTitle");
  target?.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-go]");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  go(a.dataset.go);
});
// Мапата почнува да се вчитува уште додека покажувачот е над копчето.
document.addEventListener("pointerover", (e) => { if (e.target.closest?.('[data-go="app"]')) loadLeaflet(); });
addEventListener("popstate", siteRoute);
addEventListener("hashchange", siteRoute);

// ---------- почетна: лента, анимации, гласовно демо ----------
const siteNav = document.querySelector(".lnav");
const siteOnScroll = () => siteNav?.classList.toggle("scrolled", scrollY > 8);
addEventListener("scroll", siteOnScroll, { passive: true });

if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
} else document.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));

const siteDemoBtn = document.getElementById("demoPlay");
let siteDemoOn = false;
function siteDemoStop() {
  if (!siteDemoOn) return;
  siteDemoOn = false; stopSpeaking(); siteDemoUi();
}
function siteDemoUi() {
  const tr = T[siteLang];
  document.querySelector(".vdemo")?.classList.toggle("playing", siteDemoOn);
  if (!siteDemoBtn) return;
  siteDemoBtn.setAttribute("aria-pressed", String(siteDemoOn));
  siteDemoBtn.querySelector("span").textContent = siteDemoOn ? tr.demoStop : tr.demoBtn;
}
if (siteDemoBtn) {
  if (!voiceSupport.tts) {
    siteDemoBtn.disabled = true;
    const note = document.getElementById("demoNote");
    note.hidden = false;
  }
  siteDemoBtn.addEventListener("click", () => {
    if (siteDemoOn) { siteDemoStop(); return; }
    const v = siteStore.get("voice", {});
    siteDemoOn = true; siteDemoUi();
    speak(T[siteLang].demoA, { lang: siteLang, rate: v.rate || 1, voiceName: v.names?.[siteLang] || "", onend: () => { siteDemoOn = false; siteDemoUi(); } });
  });
  onLangChange(siteDemoUi);
}

// ---------- старт ----------
applyTheme();
applyI18n();
siteRoute();
siteOnScroll();
