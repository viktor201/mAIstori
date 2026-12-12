// Десктоп распоред (≥1024px): мапата е компактна кога мирува и се шири кога се користи.
// На мобилен и таблет (<1024px) ништо од ова не се применува: распоредот останува ист.
//
// Состојби на .shell[data-map]: "compact" (мапата ~28% од ширината) | "wide" (~58%).
// Автоматски: клик/допир, превлекување, зумирање со тркалце, фокус со тастатура,
// задржување на покажувачот ~0,7 s → шири. Покажувачот излегува → по 2,5 s се собира.
// Рачно (копче, гласовна команда): „закачено“ — не се собира само, се памти во localStorage.

export const DESKTOP_MQ = "(min-width: 1024px)";

export function createMapLayout({ shell, stage, map, store, onChange }) {
  const mq = matchMedia(DESKTOP_MQ);
  const side = shell.querySelector(".side");
  const DWELL_MS = 700, COLLAPSE_MS = 2500;
  let pinned = !!store.get("mapPinned", false);
  let wide = false, inside = false, collapseTimer = 0, dwellTimer = 0;

  const desktop = () => mq.matches;
  const isFull = () => document.fullscreenElement === stage || stage.classList.contains("fs");
  const state = () => ({ wide, pinned, full: isFull(), desktop: desktop() });
  const notify = () => onChange?.(state());

  function apply(next) {
    wide = next;
    if (desktop()) shell.dataset.map = wide ? "wide" : "compact";
    else delete shell.dataset.map;
    notify();
  }
  const clearTimers = () => { clearTimeout(collapseTimer); clearTimeout(dwellTimer); };

  function expand({ pin = false } = {}) {
    if (!desktop()) return;
    clearTimeout(collapseTimer);
    if (pin && !pinned) { pinned = true; store.set("mapPinned", true); }
    if (!wide) apply(true); else notify();
  }
  function collapse() {
    if (!desktop()) return;
    clearTimers();
    if (pinned) { pinned = false; store.set("mapPinned", false); }
    if (wide) apply(false); else notify();
  }
  const toggle = () => (wide ? collapse() : expand({ pin: true }));

  function scheduleCollapse(ms = COLLAPSE_MS) {
    if (!desktop() || pinned || !wide || isFull()) return;
    clearTimeout(collapseTimer);
    collapseTimer = setTimeout(() => {
      if (!inside && !stage.contains(document.activeElement) && !pinned && !isFull()) apply(false);
    }, ms);
  }

  // ---- автоматски: употреба на мапата ----
  const fromControls = (e) => e.target.closest?.(".mapctl");
  stage.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "touch") return;
    inside = true;
    clearTimeout(collapseTimer);
    if (!wide) { clearTimeout(dwellTimer); dwellTimer = setTimeout(() => { if (inside) expand(); }, DWELL_MS); }
  });
  stage.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "touch") return;
    inside = false;
    clearTimeout(dwellTimer);
    scheduleCollapse();
  });
  stage.addEventListener("pointerdown", (e) => { if (!fromControls(e)) expand(); }); // клик, допир, почеток на превлекување
  stage.addEventListener("wheel", () => expand(), { passive: true });                // зумирање
  stage.addEventListener("focusin", (e) => { if (!fromControls(e)) expand(); });
  stage.addEventListener("focusout", () => setTimeout(() => { if (!stage.contains(document.activeElement)) scheduleCollapse(); }, 0));
  // Корисникот се враќа на главната содржина → мапата може да се смири.
  side.addEventListener("pointerdown", () => scheduleCollapse());
  side.addEventListener("focusin", () => scheduleCollapse());

  // ---- цел екран ----
  function fullscreen(on = !isFull()) {
    if (on) {
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => { stage.classList.add("fs"); notify(); });
      else stage.classList.add("fs");
    } else {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      stage.classList.remove("fs");
    }
    notify();
  }
  document.addEventListener("fullscreenchange", () => { notify(); refreshMap(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && stage.classList.contains("fs")) fullscreen(false); });

  // ---- големината на мапата: без повторно вчитување, само пресметка ----
  let raf = 0;
  function refreshMap() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => map.invalidateSize({ pan: true, animate: false }));
  }
  // За време на анимацијата (250 ms) мапата ја следи ширината, а на крајот уште една пресметка.
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => { if (desktop() || isFull()) refreshMap(); }).observe(stage);
  }
  shell.addEventListener("transitionend", (e) => { if (e.target === shell) map.invalidateSize({ pan: true, animate: false }); });

  // ---- промена мобилен ↔ десктоп ----
  mq.addEventListener("change", () => {
    clearTimers();
    inside = false;
    if (desktop()) apply(pinned); else { wide = false; delete shell.dataset.map; notify(); }
  });

  apply(desktop() && pinned);
  return { expand, collapse, toggle, fullscreen, scheduleCollapse, state, desktop, isWide: () => wide, isFull };
}
