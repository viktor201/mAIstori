// EveryStep: приказ на локацијата во живо.
//  createLeafletLiveLayer: сина точка со пулсирачки круг за точноста, стрелка за правецот,
//    изодениот пат и камера што ве следи на Leaflet мапата.
//  mountLiveControls: копчињата „Следи ме“, „Центрирај“, „Стоп“ и лентата со состојбата.
window.EveryStepLive = window.EveryStepLive || {};
(function (NS) {
  "use strict";

  /**
   * map: Leaflet мапа. isFollowing(): дали камерата да ве следи.
   * onUserMove(): корисникот сам ја помести или зумира мапата (следењето паузира).
   */
  NS.createLeafletLiveLayer = function (map, { zoom = 17, isFollowing = () => true, onUserMove = () => {} } = {}) {
    let marker = null, circle = null, trail = null, autoUntil = 0;
    const auto = () => Date.now() < autoUntil;
    map.on("dragstart", () => onUserMove());
    map.on("zoomstart", () => { if (!auto()) onUserMove(); });

    function follow(ll, force) {
      autoUntil = Date.now() + 1300; // нашите движења не ја паузираат камерата
      const z = map.getZoom();
      if (force || z < 16 || z > 18) map.setView(ll, force ? Math.min(18, Math.max(zoom, z)) : zoom, { animate: true, duration: 0.8 });
      else map.panTo(ll, { animate: true, duration: 0.8, easeLinearity: 0.4 });
    }
    function draw(p) {
      const ll = [p.lat, p.lng];
      if (!marker) {
        circle = L.circle(ll, { radius: p.acc, className: "lv-acc", interactive: false, weight: 1 }).addTo(map);
        trail = L.polyline([], { className: "lv-trail", interactive: false }).addTo(map);
        marker = L.marker(ll, { icon: L.divIcon({ className: "", iconSize: [28, 28], iconAnchor: [14, 14], html: '<div class="lv-me"><i></i><b></b></div>' }), interactive: false, keyboard: false, zIndexOffset: 1500 }).addTo(map);
      } else { marker.setLatLng(ll); circle.setLatLng(ll); circle.setRadius(p.acc); }
      trail.setLatLngs((p.path || []).map((q) => [q.lat, q.lng]));
      const el = marker.getElement()?.firstChild;
      if (el) { el.classList.toggle("dir", p.heading != null); el.style.setProperty("--h", `${Math.round(p.heading || 0)}deg`); }
      if (isFollowing()) follow(ll, false);
    }
    return {
      draw,
      recenter(p) { if (p) follow([p.lat, p.lng], true); },
      clear() { [marker, circle, trail].forEach((l) => l && l.remove()); marker = circle = trail = null; },
    };
  };

  /**
   * buttons: копчиња „Следи ме“ (по едно во секоја мапа). bar: лента со текст, „Центрирај“ и „Стоп“.
   * Враќа set({ active, following, text, warn }) и labels({ live, recenter, stop }).
   */
  NS.mountLiveControls = function ({ buttons, bar, onStart, onStop, onRecenter }) {
    const txt = bar.querySelector("[data-live=text]"), re = bar.querySelector("[data-live=recenter]"), st = bar.querySelector("[data-live=stop]");
    let state = { active: false, following: true, text: "", warn: false };
    buttons.forEach((b) => b.addEventListener("click", () => (state.active ? onStop() : onStart())));
    re.addEventListener("click", () => onRecenter());
    st.addEventListener("click", () => onStop());
    function render() {
      buttons.forEach((b) => { b.classList.toggle("on", state.active); b.setAttribute("aria-pressed", String(state.active)); });
      bar.hidden = !state.active && !state.text;
      bar.classList.toggle("warn", !!state.warn);
      txt.textContent = state.text || "";
      re.hidden = !state.active || state.following;
      st.hidden = !state.active;
    }
    return {
      set(next) { state = { ...state, ...next }; render(); },
      labels(L_) {
        buttons.forEach((b) => { b.title = L_.live; b.setAttribute("aria-label", L_.live); });
        re.querySelector("span").textContent = L_.recenter;
        st.querySelector("span").textContent = L_.stop;
      },
      get state() { return state; },
    };
  };
})(window.EveryStepLive);
