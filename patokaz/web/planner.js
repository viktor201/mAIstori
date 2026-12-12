// Планер без сервер, за статичната верзија (patokaz.html).
// Исто однесување како app/hours.py, app/safety.py и app/planner_local.py.
// Ако менуваш тука, смени и во Python (и обратно).

const DAYS = ["понеделник", "вторник", "среда", "четврток", "петок", "сабота", "недела"];
const SHORT = ["пон", "вто", "сре", "чет", "пет", "саб", "нед"];
const LIFT_X = 165;
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };

// Тековно време во Скопје: { day: 1..7 (пон = 1), min: минути од полноќ }
export function skopjeNow(date = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Skopje", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(date).map((p) => [p.type, p.value]));
  const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday) + 1;
  return { day, min: (Number(parts.hour) % 24) * 60 + Number(parts.minute) };
}

export function describeHours(h) {
  if (!h) return "нема податок";
  if (h.always) return "0–24, секој ден";
  const d = h.days;
  const run = d.length > 1 && d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  let text = `${run ? `${SHORT[d[0] - 1]}–${SHORT[d[d.length - 1] - 1]}` : d.map((x) => SHORT[x - 1]).join(", ")} ${h.open}–${h.close}`;
  if (h.break) text += `, пауза ${h.break[0]}–${h.break[1]}`;
  return text;
}

export function hoursStatus(h, now) {
  if (!h) return { open_now: null, state: "unknown", text: "Нема податок за работно време" };
  if (h.always) return { open_now: true, state: "open", text: "Отворено 0–24" };
  const o = hm(h.open), c = hm(h.close), b = h.break;
  if (h.days.includes(now.day) && now.min >= o && now.min < c) {
    if (b && now.min >= hm(b[0]) && now.min < hm(b[1])) return { open_now: false, state: "break", text: `Пауза до ${b[1]}` };
    return { open_now: true, state: "open", text: `Отворено до ${h.close}${b ? ` (пауза ${b[0]}–${b[1]})` : ""}` };
  }
  for (let i = 0; i < 8; i++) {
    const d = ((now.day - 1 + i) % 7) + 1;
    if (h.days.includes(d) && (i > 0 || now.min < o)) {
      const when = i === 0 ? "денес" : i === 1 ? "утре" : `во ${DAYS[d - 1]}`;
      return { open_now: false, state: "closed", text: `Затворено. Отвора ${when} во ${h.open}` };
    }
  }
  return { open_now: false, state: "closed", text: "Затворено" };
}

// ---------- безбедност ----------
const SOS = new RegExp([
  "болк\\p{L}* во град", "градите ме", "ме стега во град", "тешко диш", "не можам да диш", "се гушам", "гуши",
  "силно крвав", "крвавењ", "крвари", "губ\\p{L}* свест", "изгуби\\p{L}* свест", "онесвест", "несвест", "не реагира",
  "самоповред", "самоубиств", "да се убијам", "да се самоубијам", "не сакам да живеам",
  "мозочен удар", "инфаркт", "срцев удар", "конвулзи", "напад на епилепс", "отров",
  "dhimbje (në )?gjoks", "nuk marr frymë", "s'?marr frymë", "gjakderdhje", "humb\\p{L}* vetëdij", "pa vetëdije",
  "vetëvras", "të vras veten", "infarkt", "goditje në tru",
  "chest pain", "can'?t breathe", "cannot breathe", "short of breath", "heavy bleeding", "bleeding heavily",
  "unconscious", "passed out", "fainted", "suicid", "kill myself", "self[- ]harm", "hurt myself",
  "stroke", "heart attack", "seizure", "overdose", "poison",
].join("|"), "iu");

export const isEmergency = (text) => SOS.test(text || "");

export function guessLanguage(text, preferred = "mk") {
  if (/[а-шѓѕјљњќџ]/i.test(text || "")) return "mk";
  if (/[ëç]|\b(dhe|nuk|është|më|për|ku)\b/i.test(text || "")) return "sq";
  if (/[a-z]/i.test(text || "")) return "en";
  return preferred;
}

const EMERGENCY_TEXT = {
  mk: {
    summary: "Ова звучи итно. Веднаш јавете се на 194 (Итна медицинска помош) или 112.",
    step: "Итна помош — одете директно, без шалтери и редови",
    route: "Ако ви е лошо, не возете сами. Повикајте 194 или замолете некој да ве донесе до влезот за Итна помош.",
    warnings: ["Не чекајте во редови и не одете на шалтери.", "Ако некој е во опасност по живот, останете со него додека не пристигне помош.", "Патоказ не дава медицински совети. Слушајте ги упатствата од диспечерот на 194/112."],
    plan_b: "Ако не можете да стигнете, јавете се на 194 или 112 и чекајте ја брзата помош.",
  },
  sq: {
    summary: "Kjo duket urgjente. Telefononi menjëherë 194 (Ndihma e shpejtë mjekësore) ose 112.",
    step: "Ndihma e shpejtë — shkoni drejtpërdrejt, pa sportele dhe radhë",
    route: "Nëse ndiheni keq, mos voziteni vetë. Telefononi 194 ose kërkoni dikë t'ju sjellë te hyrja e Urgjencës.",
    warnings: ["Mos prisni në radhë dhe mos shkoni te sportelet.", "Nëse dikush është në rrezik për jetën, qëndroni me të derisa të vijë ndihma.", "Patokaz nuk jep këshilla mjekësore. Ndiqni udhëzimet e dispeçerit në 194/112."],
    plan_b: "Nëse nuk mund të arrini, telefononi 194 ose 112 dhe prisni ambulancën.",
  },
  en: {
    summary: "This sounds urgent. Call 194 (emergency medical service) or 112 right now.",
    step: "Emergency department — go straight there, no counters or queues",
    route: "If you feel unwell, do not drive yourself. Call 194 or ask someone to bring you to the Emergency entrance.",
    warnings: ["Do not wait in queues or go to service counters.", "If someone's life is in danger, stay with them until help arrives.", "Patokaz does not give medical advice. Follow the instructions of the 194/112 dispatcher."],
    plan_b: "If you cannot get there, call 194 or 112 and wait for the ambulance.",
  },
};

// ---------- помошни ----------
export function roomIndex(inst) {
  const out = {};
  inst.floors.forEach((f) => f.rooms.forEach((r) => { out[r.id] = [r, f.level]; }));
  return out;
}

export function haversineKm(a, b) {
  const rad = (x) => (x * Math.PI) / 180;
  const [lat1, lon1, lat2, lon2] = [a[0], a[1], b[0], b[1]].map(rad);
  const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function travel(inst, loc) {
  if (!loc) return ["bus", null, null];
  const km = haversineKm([loc.lat, loc.lng], inst.coords);
  if (km < 1.5) return ["walk", Math.round((km / 4.5) * 60) + 2, km];
  if (km < 20) return ["bus", Math.round(((km * 1.3) / 18) * 60) + 10, km];
  return ["car", Math.round(((km * 1.25) / 60) * 60) + 10, km];
}

const doorX = (r) => r.x + r.w / 2;

function chooseEntrance(inst, stepFree, first, emergency = false) {
  let opts = inst.entrances.filter((e) => e.step_free || !stepFree);
  const er = inst.emergency?.entrance;
  if (emergency && er) { const m = opts.find((e) => e.id === er); if (m) return m; }
  const nonEr = opts.filter((e) => e.id !== er);
  if (nonEr.length) opts = nonEr;
  if (!first) return opts[0];
  const [room, level] = first;
  const target = level === 0 ? doorX(room) : LIFT_X;
  return opts.reduce((a, b) => (Math.abs(b.corridor_x - target) < Math.abs(a.corridor_x - target) ? b : a));
}

function routeText(inst, mode, ent, km) {
  const access = Object.fromEntries((inst.access || []).map((a) => [a.mode, a.text]));
  const parts = [];
  if (km !== null) parts.push(`Растојание по права линија: околу ${km.toFixed(1)} км.`);
  if (access[mode]) parts.push(access[mode]);
  parts.push(`Влезете на: ${ent.name}. ${ent.note || ""}`.trim());
  return parts.join(" ");
}

const uniq = (a) => [...new Set(a)];
const emptyPlan = (extra) => ({
  emergency: false, institution_id: null, summary: "", clarifying_questions: [], pre_visit_checklist: [],
  total_estimate: { minutes: null, confidence: "low" }, route_to_institution: null, steps: [], warnings: [], last_updated: null, ...extra,
});

export function emergencyPlan(inst, lang, loc, stepFree) {
  const t = EMERGENCY_TEXT[lang] || EMERGENCY_TEXT.mk;
  const plan = emptyPlan({ emergency: true, institution_id: inst?.id ?? null, summary: t.summary, warnings: [...t.warnings], last_updated: inst?.last_updated ?? null });
  if (!inst?.emergency) return plan;
  const [room, level] = roomIndex(inst)[inst.emergency.room];
  const ent = chooseEntrance(inst, stepFree, [room, level], true);
  plan.route_to_institution = { mode: "car", entrance: ent.name, instructions: `${t.route} ${inst.emergency.note || ""}`.trim() };
  plan.total_estimate.minutes = travel(inst, loc)[1];
  plan.steps = [{
    order: 1, task: t.step, floor: level, room: room.name, map_node_id: room.id, documents_needed: [], cost: null,
    where_to_pay: null, processing_time: null, open_now: true, step_estimate_minutes: null,
    step_free_route: !!ent.step_free, plan_b: t.plan_b, needs_verification: inst.data_status === "demo",
  }];
  return plan;
}

export function nearestEmergency(insts, loc) {
  const withEr = Object.values(insts).filter((i) => i.emergency);
  if (!withEr.length) return null;
  if (!loc) return withEr[0];
  return withEr.reduce((a, b) => (haversineKm([loc.lat, loc.lng], b.coords) < haversineKm([loc.lat, loc.lng], a.coords) ? b : a));
}

const score = (svc, text) => svc.keywords.reduce((s, k) => s + (text.includes(k.toLowerCase()) ? k.length : 0), 0);

export function planLocal(message, insts, instId, loc, prefs, now) {
  const text = message.toLowerCase();
  const pool = insts[instId] ? [insts[instId]] : Object.values(insts);

  let best = null, matched = [];
  for (const inst of pool) {
    const found = inst.services.map((s) => [score(s, text), s]).filter(([sc]) => sc > 0)
      .sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, s]) => s);
    if (found.length && (!matched.length || found.length > matched.length)) { best = inst; matched = found; }
  }
  if (!matched.length) {
    const inst = pool[0];
    const names = pool.flatMap((i) => i.services.map((s) => s.name)).slice(0, 6);
    return emptyPlan({
      institution_id: pool.length === 1 ? inst.id : null,
      summary: "Ми треба малку повеќе информации за да ве насочам.",
      clarifying_questions: [`Што точно треба да завршите? На пример: ${names.join(", ")}.`],
      last_updated: inst.last_updated,
    });
  }

  const inst = best, index = roomIndex(inst);
  const questions = [], warnings = [], explain = [], outside = [];
  const collected = new Map();
  for (const svc of matched) {
    if (svc.explain) explain.push(svc.explain);
    for (const st of svc.steps) {
      if (!st.rooms.length) { outside.push([svc, st]); continue; }
      let roomId = null;
      for (const [k, rid] of Object.entries(st.room_by_keyword || {})) if (text.includes(k)) { roomId = rid; break; }
      if (!roomId && st.room_by_keyword && st.ask_if_unknown) questions.push(st.ask_if_unknown);
      if (!roomId) {
        const open = st.rooms.filter((r) => hoursStatus(index[r][0].hours, now).open_now);
        roomId = (open.length ? open : st.rooms)[0];
      }
      if (collected.has(roomId)) {
        const c = collected.get(roomId);
        if (!c.task.includes(st.task)) c.task += ` + ${st.task.toLowerCase()}`;
        c.documents = uniq([...c.documents, ...st.documents]);
        continue;
      }
      collected.set(roomId, { ...st, roomId, documents: [...st.documents], svc });
    }
  }

  const ordered = [...collected.values()].sort((a, b) => {
    const ka = [a.phase < 3 ? a.phase : 9, index[a.roomId][1], doorX(index[a.roomId][0])];
    const kb = [b.phase < 3 ? b.phase : 9, index[b.roomId][1], doorX(index[b.roomId][0])];
    return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2];
  });
  const first = ordered.length ? index[ordered[0].roomId] : null;
  const ent = chooseEntrance(inst, !!prefs.step_free, first);
  const [mode, travelMin, km] = travel(inst, loc);

  let steps = [], total = travelMin || 0, prevFloor = 0, checklist = [], pay = false;
  const demo = inst.data_status === "demo";
  for (const st of ordered) {
    const [room, level] = index[st.roomId];
    const s = hoursStatus(room.hours, now);
    let planB = st.plan_b || "";
    if (s.state === "break" || s.state === "closed") { planB = `${s.text}. ${planB}`.trim(); warnings.push(`${room.name}: ${s.text}.`); }
    if (inst.eservice && !planB.includes("uslugi.gov.mk")) planB += " Проверете дали услугата е достапна и на uslugi.gov.mk.";
    if (st.notes) warnings.push(st.notes);
    if (st.cost == null || st.where_to_pay) pay = true;
    if (st.phase < 3) { total += (st.minutes || 0) + Math.abs(level - prevFloor) * 3; prevFloor = level; }
    checklist.push(...st.documents);
    steps.push({
      order: steps.length + 1, task: st.task, floor: level, room: room.name, map_node_id: room.id,
      documents_needed: st.documents, cost: st.cost ?? null, where_to_pay: st.where_to_pay ?? null,
      processing_time: st.processing_time ?? null, open_now: s.open_now, step_estimate_minutes: st.minutes ?? null,
      step_free_route: true, plan_b: planB.trim(), needs_verification: !!(st.cost == null || st.svc.needs_verification || demo),
    });
  }
  for (const [, st] of outside) {
    checklist.push(...st.documents);
    steps.push({
      order: steps.length + 1, task: st.task, floor: null, room: st.outside || "Надвор од зградата", map_node_id: null,
      documents_needed: st.documents, cost: st.cost ?? null, where_to_pay: st.where_to_pay ?? null,
      processing_time: st.processing_time ?? null, open_now: null, step_estimate_minutes: st.minutes ?? null,
      step_free_route: true, plan_b: st.plan_b || "", needs_verification: true,
    });
  }

  if (steps.some((s) => s.cost === null)) warnings.push("Цената за некои чекори ја нема во податоците. Проверете ја на шалтерот.");
  if (pay) checklist.push("Готовина или платежна картичка");
  if (!inst.crowd_data) warnings.push("Проценката на времето е груба: нема податоци за гужви.");
  if (demo) warnings.push(inst.data_note || "Демо податоци — треба да се потврдат.");
  if (prefs.senior && steps.length > 4) { steps = steps.slice(0, 4); warnings.push("Прикажани се првите 4 чекори. Прашајте на Информации за следните."); }

  const names = matched.map((s) => s.name.toLowerCase()).join(" и ");
  return emptyPlan({
    institution_id: inst.id,
    summary: [`Ќе завршите: ${names} во ${inst.name.mk}.`, ...explain].join(" "),
    clarifying_questions: uniq(questions).slice(0, 2),
    pre_visit_checklist: uniq(checklist),
    total_estimate: { minutes: total || null, confidence: "low" },
    route_to_institution: { mode, entrance: ent.name, instructions: routeText(inst, mode, ent, km) },
    steps, warnings: uniq(warnings), last_updated: inst.last_updated,
  });
}

// Цел одговор, ист како POST /api/plan на серверот.
export function planOffline(req, insts) {
  const now = skopjeNow();
  const prefs = req.preferences || {};
  const lang = guessLanguage(req.message, prefs.language || "mk");
  if (isEmergency(req.message)) {
    let inst = insts[req.institution_id];
    if (!inst?.emergency) inst = nearestEmergency(insts, req.location);
    return { plan: emergencyPlan(inst, lang, req.location, !!prefs.step_free), source: "safety" };
  }
  const plan = planLocal(req.message, insts, req.institution_id, req.location, prefs, now);
  if (lang !== "mk") plan.warnings.unshift({ sq: "Pa lidhje me AI: përgjigjja është në maqedonisht.", en: "Offline mode: this answer is in Macedonian." }[lang]);
  return { plan, source: "local" };
}
