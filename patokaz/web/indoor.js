// Внатрешен план: граф на ходници, скали, лифтови и влезови + цртање во SVG.
// Секоја соба има "врата" на ходникот; ходникот е хоризонтална лента по средината на катот.
export const W = 1000, H = 560, TOP = 250, BOT = 310, CY = 280;

export const doorOf = (r) => ({ x: r.x + r.w / 2, y: r.side === "top" ? TOP : BOT });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function buildGraph(inst, stepFree) {
  const nodes = new Map(), adj = new Map();
  const add = (id, n) => { nodes.set(id, n); adj.set(id, []); };
  const link = (a, b, w, kind = "walk") => { adj.get(a).push({ to: b, w, kind }); adj.get(b).push({ to: a, w, kind }); };

  for (const f of inst.floors) {
    const xs = new Set(f.rooms.map((r) => doorOf(r).x));
    if (f.level === 0) inst.entrances.forEach((e) => xs.add(e.corridor_x));
    const sorted = [...xs].sort((a, b) => a - b);
    sorted.forEach((x) => add(`c${f.level}_${x}`, { floor: f.level, x, y: CY }));
    sorted.slice(1).forEach((x, i) => link(`c${f.level}_${sorted[i]}`, `c${f.level}_${x}`, x - sorted[i]));
    for (const r of f.rooms) {
      const d = doorOf(r);
      add(r.id, { floor: f.level, x: d.x, y: d.y, room: r });
      link(r.id, `c${f.level}_${d.x}`, 30);
    }
  }
  for (const e of inst.entrances) {
    if (stepFree && !e.step_free) continue;
    add(e.id, { floor: 0, x: e.x, y: e.y, entrance: e });
    link(e.id, `c0_${e.corridor_x}`, Math.hypot(e.x - e.corridor_x, e.y - CY));
  }
  // вертикални врски: иста vgroup + ист тип на соседни катови
  const groups = {};
  inst.floors.forEach((f) => f.rooms.filter((r) => r.vgroup).forEach((r) => {
    (groups[`${r.kind}:${r.vgroup}`] ||= []).push({ id: r.id, level: f.level });
  }));
  for (const [key, list] of Object.entries(groups)) {
    const stairs = key.startsWith("stairs");
    if (stairs && stepFree) continue;
    list.sort((a, b) => a.level - b.level);
    list.slice(1).forEach((n, i) => link(list[i].id, n.id, stairs ? 120 : 160, stairs ? "stairs" : "elevator"));
  }
  return { nodes, adj };
}

function dijkstra(g, from, to) {
  const dist = new Map([[from, 0]]), prev = new Map(), done = new Set();
  while (true) {
    let u = null, best = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < best) { best = d; u = k; }
    if (u === null) return null;
    if (u === to) break;
    done.add(u);
    for (const e of g.adj.get(u) || []) {
      const nd = best + e.w;
      if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, { id: u, kind: e.kind }); }
    }
  }
  const path = [{ id: to, kind: "walk" }];
  for (let p = prev.get(to); p; p = prev.get(p.id)) path.unshift({ id: p.id, kind: p.kind });
  return path;
}

// Рута низ сите чекори: влез → чекор 1 → чекор 2 → ...
export function routeThrough(inst, entranceId, stopIds, stepFree) {
  const g = buildGraph(inst, stepFree);
  const ids = [entranceId, ...stopIds].filter((id) => g.nodes.has(id));
  const out = [];
  for (let i = 1; i < ids.length; i++) {
    const p = dijkstra(g, ids[i - 1], ids[i]);
    if (p) out.push(...(out.length ? p.slice(1) : p));
  }
  return out.map((p) => ({ ...p, ...g.nodes.get(p.id) }));
}

export function pickEntrance(inst, name, stepFree, firstStop) {
  const ok = inst.entrances.filter((e) => e.step_free || !stepFree);
  const byName = ok.find((e) => name && (e.name === name || name.includes(e.name) || e.name.includes(name)));
  if (byName) return byName;
  const er = inst.emergency?.entrance;
  const pool = ok.filter((e) => e.id !== er);
  const list = pool.length ? pool : ok;
  if (!firstStop) return list[0];
  return list.reduce((a, b) => (Math.abs(b.corridor_x - firstStop.x) < Math.abs(a.corridor_x - firstStop.x) ? b : a));
}

function wrap(text, maxChars) {
  const words = String(text).split(/\s+/), lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}

// Цртање на еден кат. route: резултат од routeThrough; stops: [{id, n}]
export function drawFloor(svg, inst, level, { route = [], stops = [], found = null, stepFree = false, t }) {
  const floor = inst.floors.find((f) => f.level === level);
  const hit = new Map(stops.map((s) => [s.id, s.n]));
  let html = `<rect class="shell-rect" x="4" y="24" width="${W - 8}" height="${H - 48}" rx="14"/>`;
  html += `<rect class="corr" x="4" y="${TOP}" width="${W - 8}" height="${BOT - TOP}"/>`;
  for (const r of floor.rooms) {
    const y = r.side === "top" ? 30 : BOT, h = r.side === "top" ? TOP - 30 : H - 30 - BOT;
    // наслов (на пр. „Шалтер 1“) + опис со помали букви (на пр. „Прием и регистрација“)
    const [head, ...rest] = r.name.split(" — ");
    const big = r.w < 120 ? 14 : 15, small = 12.5;
    const lines = [
      ...wrap(head, Math.max(3, Math.floor((r.w - 10) / (big * 0.56)))).map((s) => [s, big, 1]),
      ...(rest.length ? wrap(rest.join(" — "), Math.max(4, Math.floor((r.w - 10) / (small * 0.55)))).map((s) => [s, small, 0]) : []),
    ];
    const cx = r.x + r.w / 2;
    let ty = y + h / 2 - (lines.length - 1) * 8.5 + 5;
    const cls = `room k-${r.kind}${hit.has(r.id) ? " hit" : ""}${found === r.id ? " found" : ""}`;
    html += `<g class="${cls}" data-id="${esc(r.id)}" tabindex="0" role="button" aria-label="${esc(r.name)}">
      <rect x="${r.x}" y="${y}" width="${r.w}" height="${h}" rx="6"/>
      <text text-anchor="middle">${lines.map(([s, size, bold], i) => `<tspan x="${cx}" y="${ty + i * 17}" style="font-size:${size}px;font-weight:${bold ? 600 : 400}">${esc(s)}</tspan>`).join("")}</text>
    </g>`;
  }
  if (level === 0) {
    for (const e of inst.entrances) {
      const blocked = stepFree && !e.step_free;
      const lx = Math.min(Math.max(e.x, 70), W - 70), ly = e.y >= H ? H - 4 : e.y - 22;
      const arrow = e.y >= H ? `M${e.x - 14} ${H - 8} L${e.x + 14} ${H - 8} L${e.x} ${H - 26}Z`
        : e.x <= 0 ? `M6 ${e.y - 14} L6 ${e.y + 14} L26 ${e.y}Z` : `M${W - 6} ${e.y - 14} L${W - 6} ${e.y + 14} L${W - 26} ${e.y}Z`;
      const label = e.y >= H ? "" : `<text x="${lx}" y="${ly}" text-anchor="middle">${esc(e.name)}</text>`;
      html += `<g class="ent${blocked ? " blocked" : ""}"><path d="${arrow}"/>${label}</g>`;
      if (e.y >= H) html += `<g class="ent${blocked ? " blocked" : ""}"><text x="${e.x}" y="${H - 34}" text-anchor="middle">${esc(e.name)}</text></g>`;
    }
  }
  // рута на овој кат
  const segs = [];
  let cur = [];
  route.forEach((p, i) => {
    if (p.floor === level) cur.push(p);
    const next = route[i + 1];
    if (cur.length && (!next || next.floor !== level)) { segs.push(cur); cur = []; }
  });
  for (const s of segs) {
    if (s.length < 2) continue;
    const d = s.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
    html += `<path class="route" d="${d}"/><path class="route2" d="${d}"/>`;
  }
  // премини меѓу катови
  route.forEach((p, i) => {
    const next = route[i + 1];
    if (p.floor === level && next && next.floor !== level) {
      const label = `${next.kind === "stairs" ? "⇅" : "▲▼"} ${next.floor}`;
      html += `<g class="xfer"><title>${esc((next.kind === "stairs" ? t.stairs : t.lift) + " " + next.floor)}</title><circle cx="${p.x}" cy="${p.y + 28}" r="20"/><text x="${p.x}" y="${p.y + 33}" text-anchor="middle">${esc(label)}</text></g>`;
    }
  });
  for (const s of stops) {
    const n = route.find((p) => p.id === s.id) || (() => {
      const r = floor.rooms.find((x) => x.id === s.id);
      return r ? { ...doorOf(r), floor: level } : null;
    })();
    if (!n || n.floor !== level) continue;
    html += `<g class="badge"><circle cx="${n.x}" cy="${n.y}" r="17"/><text x="${n.x}" y="${n.y + 6}" text-anchor="middle">${s.n}</text></g>`;
  }
  const start = route[0];
  if (start?.entrance && level === 0) {
    html += `<g class="badge"><circle cx="${Math.min(Math.max(start.x, 22), W - 22)}" cy="${Math.min(start.y, H - 22)}" r="13"/></g>`;
  }
  svg.innerHTML = html;
}

export const floorsInRoute = (route) => new Set(route.map((p) => p.floor));
