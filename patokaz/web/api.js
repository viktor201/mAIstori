// Еден слој за податоци: со сервер (fetch кон /api) или без сервер (patokaz.html, податоците се вградени).
import { describeHours, hoursStatus, skopjeNow, planOffline } from "./planner.js";

const D = window.PATOKAZ_DATA;
export const STATIC = !!D;

const summarize = (i) => ({
  id: i.id, type: i.type, name: i.name, city: i.city, address: i.address, coords: i.coords,
  coords_verified: !!i.coords_verified, indoor: true, last_updated: i.last_updated, data_status: i.data_status,
  services: i.services.map((s) => s.name),
});

export async function getInstitutions() {
  if (STATIC) return { institutions: Object.values(D.institutions).map(summarize), pins: D.pins };
  const r = await fetch("/api/institutions");
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

export async function getInstitution(id) {
  if (!STATIC) {
    const r = await fetch(`/api/institutions/${encodeURIComponent(id)}`);
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  const inst = JSON.parse(JSON.stringify(D.institutions[id]));
  const now = skopjeNow();
  inst.floors.forEach((f) => f.rooms.forEach((r) => { r.hours_text = describeHours(r.hours); r.status = hoursStatus(r.hours, now); }));
  return inst;
}

export async function makePlan(body) {
  if (STATIC) return planOffline(body, D.institutions);
  const r = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
