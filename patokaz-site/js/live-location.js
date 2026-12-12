// EveryStep: служба за следење на локацијата во живо (како навигација).
// Само логика, без цртање: watchPosition, филтер за лоши мерења, мазнење, правец на движење,
// најмногу едно известување во секунда и пауза кога апликацијата не е на екран (штеди батерија).
window.EveryStepLive = window.EveryStepLive || {};
(function (NS) {
  "use strict";
  const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
  // растојание во метри меѓу две точки {lat, lng}
  function distM(a, b) {
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.asin(Math.sqrt(h));
  }
  // правец од a кон b, во степени од север (0–360)
  function bearing(a, b) {
    const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
    return (deg(Math.atan2(y, x)) + 360) % 360;
  }

  /**
   * createLiveLocation({ maxAccuracy, minInterval, onUpdate, onError, onStatus })
   *  onUpdate({ lat, lng, acc, heading, speed, t, path })  најмногу еднаш во minInterval ms
   *  onError(code)   "denied" | "unavailable" | "timeout" | "unsupported" | "insecure"
   *  onStatus(state, info)  "waiting" | "weak" (info.acc) | "ok" | "stopped"
   */
  NS.createLiveLocation = function (opts = {}) {
    const maxAccuracy = opts.maxAccuracy ?? 50, minInterval = opts.minInterval ?? 1000;
    const onUpdate = opts.onUpdate || (() => {}), onError = opts.onError || (() => {}), onStatus = opts.onStatus || (() => {});
    let watchId = null, wanted = false, last = null, path = [], pending = null, timer = null, lastEmit = 0, rejects = 0;

    function emit() {
      timer = null;
      if (!pending) return;
      lastEmit = Date.now();
      const p = pending; pending = null;
      onUpdate(p);
    }
    // UI најмногу еднаш во секунда
    function schedule(p) {
      pending = p;
      if (!timer) timer = setTimeout(emit, Math.max(0, minInterval - (Date.now() - lastEmit)));
    }
    function onPos(pos) {
      const c = pos.coords, fix = { lat: c.latitude, lng: c.longitude, acc: c.accuracy, t: pos.timestamp || Date.now(), speed: c.speed, heading: c.heading };
      // 1) лоша точност: не се црта, само се кажува
      if (!(fix.acc <= maxAccuracy)) { onStatus("weak", { acc: Math.round(fix.acc) }); return; }
      onStatus("ok", { acc: Math.round(fix.acc) });
      let s;
      if (!last) s = { lat: fix.lat, lng: fix.lng };
      else {
        const d = distM(last, fix), dt = Math.max(0.2, (fix.t - last.t) / 1000);
        // 2) скок: побрзо од ~150 км/ч за кратко време е грешка во мерењето.
        //    Ако 3 мерења по ред „скокаат“, навистина сте се преместиле: се прифаќа новата позиција.
        const jump = d / dt > 42 && dt < 30;
        if (jump && ++rejects < 3) return;
        const reset = jump || dt >= 30;
        rejects = 0;
        // 3) мазнење (low-pass): поточното мерење има поголема тежина; по скок или долга пауза се прифаќа веднаш
        const k = reset ? 1 : Math.min(1, Math.max(0.25, (last.acc / (last.acc + fix.acc)) * 1.3));
        s = { lat: last.lat + (fix.lat - last.lat) * k, lng: last.lng + (fix.lng - last.lng) * k };
      }
      // 4) правец: од уредот (компас/GPS) додека се движите, инаку од последните две точки
      let heading = last ? last.heading : null;
      if (fix.heading != null && !Number.isNaN(fix.heading) && (fix.speed == null || fix.speed > 0.5)) heading = fix.heading;
      else if (last && distM(last, s) > 3) heading = bearing(last, s);
      last = { lat: s.lat, lng: s.lng, acc: Math.round(fix.acc), t: fix.t, heading, speed: fix.speed };
      // 5) изоден пат: нова точка на секои ~4 м
      if (!path.length || distM(path[path.length - 1], s) > 4) { path.push({ lat: s.lat, lng: s.lng }); if (path.length > 2000) path.shift(); }
      schedule({ ...last, path });
    }
    function onErr(e) {
      const code = e.code === 1 ? "denied" : e.code === 2 ? "unavailable" : e.code === 3 ? "timeout" : "unavailable";
      onError(code);
      if (code === "denied") stop();
    }
    function watch() {
      if (watchId === null) watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 });
    }
    function unwatch() {
      if (watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
    }
    // кога апликацијата не е на екран, GPS-от се гаси; кога ќе се вратите, продолжува
    function onVisibility() { if (wanted) (document.hidden ? unwatch() : watch()); }

    function start() {
      if (wanted) return true;
      if (!("geolocation" in navigator)) { onError("unsupported"); return false; }
      if (!window.isSecureContext) { onError("insecure"); return false; }
      wanted = true; last = null; path = []; rejects = 0;
      document.addEventListener("visibilitychange", onVisibility);
      onStatus("waiting");
      watch();
      return true;
    }
    function stop() {
      if (!wanted) return;
      wanted = false;
      unwatch();
      clearTimeout(timer); timer = null; pending = null;
      document.removeEventListener("visibilitychange", onVisibility);
      onStatus("stopped", { last });
    }
    return { start, stop, get active() { return wanted; }, get last() { return last; } };
  };
  NS.distM = distM;
  NS.bearing = bearing;
})(window.EveryStepLive);
