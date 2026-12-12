"""Локален планер без AI.

Се користи (1) за итни случаи, веднаш, без да се чека моделот, и (2) кога нема пристап
до Claude API. Работи со клучни зборови од data/, затоа е поедноставен, но никогаш
не измислува: сè што враќа доаѓа од INSTITUTION_DATA.
"""
import math
from datetime import datetime

from .data import institutions, rooms
from .hours import status
from .safety import EMERGENCY_TEXT

LIFT_X = 165  # вратата на лифтот во демо-плановите


def haversine_km(a, b) -> float:
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def travel(inst: dict, location: dict | None) -> tuple[str, int | None, float | None]:
    """(mode, minutes, km) — груба проценка по права линија."""
    if not location:
        return "bus", None, None
    km = haversine_km((location["lat"], location["lng"]), inst["coords"])
    if km < 1.5:
        return "walk", round(km / 4.5 * 60) + 2, km
    if km < 20:
        return "bus", round(km * 1.3 / 18 * 60) + 10, km
    return "car", round(km * 1.25 / 60 * 60) + 10, km


def door_x(room: dict) -> float:
    return room["x"] + room["w"] / 2


def pick_entrance(inst: dict, step_free: bool, first_room: tuple[dict, int] | None, emergency=False) -> dict:
    options = [e for e in inst["entrances"] if e.get("step_free") or not step_free]
    if emergency and inst.get("emergency"):
        match = [e for e in options if e["id"] == inst["emergency"]["entrance"]]
        if match:
            return match[0]
    options = [e for e in options if not (inst.get("emergency") and e["id"] == inst["emergency"]["entrance"])] or options
    if not first_room:
        return options[0]
    room, level = first_room
    target = door_x(room) if level == 0 else LIFT_X
    return min(options, key=lambda e: abs(e["corridor_x"] - target))


def score(service: dict, text: str) -> int:
    return sum(len(k) for k in service["keywords"] if k.lower() in text)


def route_text(inst: dict, mode: str, entrance: dict, km: float | None) -> str:
    access = {a["mode"]: a["text"] for a in inst.get("access", [])}
    parts = []
    if km is not None:
        parts.append(f"Растојание по права линија: околу {km:.1f} км.")
    if access.get(mode):
        parts.append(access[mode])
    parts.append(f"Влезете на: {entrance['name']}. {entrance.get('note', '')}".strip())
    return " ".join(parts)


def emergency_plan(inst: dict | None, lang: str, location: dict | None, step_free: bool) -> dict:
    t = EMERGENCY_TEXT.get(lang, EMERGENCY_TEXT["mk"])
    plan = {
        "emergency": True, "institution_id": inst["id"] if inst else None, "summary": t["summary"],
        "clarifying_questions": [], "pre_visit_checklist": [],
        "total_estimate": {"minutes": None, "confidence": "low"}, "route_to_institution": None,
        "steps": [], "warnings": list(t["warnings"]), "last_updated": inst.get("last_updated") if inst else None,
    }
    if not inst or not inst.get("emergency"):
        return plan
    em = inst["emergency"]
    room, level = rooms(inst)[em["room"]]
    entrance = pick_entrance(inst, step_free, (room, level), emergency=True)
    mode, minutes, km = travel(inst, location)
    plan["route_to_institution"] = {"mode": "car", "entrance": entrance["name"], "instructions": f"{t['route']} {em.get('note', '')}".strip()}
    plan["total_estimate"]["minutes"] = minutes
    plan["steps"] = [{
        "order": 1, "task": t["step"], "floor": level, "room": room["name"], "map_node_id": room["id"],
        "documents_needed": [], "cost": None, "where_to_pay": None, "processing_time": None,
        "open_now": True, "step_estimate_minutes": None, "step_free_route": bool(entrance.get("step_free")),
        "plan_b": t["plan_b"], "needs_verification": inst.get("data_status") == "demo",
    }]
    return plan


def nearest_emergency(location: dict | None) -> dict | None:
    with_er = [i for i in institutions().values() if i.get("emergency")]
    if not with_er:
        return None
    if not location:
        return with_er[0]
    return min(with_er, key=lambda i: haversine_km((location["lat"], location["lng"]), i["coords"]))


def plan_local(message: str, institution_id: str | None, location: dict | None, prefs: dict, at: datetime) -> dict:
    text = message.lower()
    pool = [institutions()[institution_id]] if institution_id in institutions() else list(institutions().values())

    # најдобра институција и услугите што одговараат
    best, matched = None, []
    for inst in pool:
        found = sorted(((score(s, text), s) for s in inst["services"]), key=lambda p: -p[0])
        found = [s for sc, s in found if sc > 0][:3]
        if found and (not matched or len(found) > len(matched)):
            best, matched = inst, found
    if not matched:
        inst = pool[0]
        names = [s["name"] for i in pool for s in i["services"]][:6]
        return {
            "emergency": False, "institution_id": inst["id"] if len(pool) == 1 else None,
            "summary": "Ми треба малку повеќе информации за да ве насочам.",
            "clarifying_questions": ["Што точно треба да завршите? На пример: " + ", ".join(names) + "."],
            "pre_visit_checklist": [], "total_estimate": {"minutes": None, "confidence": "low"},
            "route_to_institution": None, "steps": [], "warnings": [], "last_updated": inst.get("last_updated"),
        }

    inst, index = best, rooms(best)
    questions, warnings, explain = [], [], []
    collected: dict[str, dict] = {}
    outside = []
    for svc in matched:
        if svc.get("explain"):
            explain.append(svc["explain"])
        for st in svc["steps"]:
            if not st["rooms"]:
                outside.append((svc, st))
                continue
            room_id = None
            for key, rid in (st.get("room_by_keyword") or {}).items():
                if key in text:
                    room_id = rid
                    break
            if not room_id and st.get("room_by_keyword") and st.get("ask_if_unknown"):
                questions.append(st["ask_if_unknown"])
            if not room_id:  # прв шалтер што работи сега, инаку првиот
                open_ids = [r for r in st["rooms"] if status(index[r][0].get("hours"), at)["open_now"]]
                room_id = (open_ids or st["rooms"])[0]
            if room_id in collected:  # иста соба за две услуги: еден чекор
                c = collected[room_id]
                c["task"] += f" + {st['task'].lower()}" if st["task"] not in c["task"] else ""
                c["documents"] = list(dict.fromkeys(c["documents"] + st["documents"]))
                continue
            collected[room_id] = {**st, "room_id": room_id, "documents": list(st["documents"]), "svc": svc}

    room0 = index[next(iter(collected))] if collected else None
    ordered = sorted(collected.values(), key=lambda s: (s["phase"] if s["phase"] < 3 else 9, index[s["room_id"]][1], door_x(index[s["room_id"]][0])))
    first = index[ordered[0]["room_id"]] if ordered else room0
    entrance = pick_entrance(inst, prefs.get("step_free", False), first)
    mode, travel_min, km = travel(inst, location)

    steps, total, prev_floor, checklist, pay = [], travel_min or 0, 0, [], False
    demo = inst.get("data_status") == "demo"
    for st in ordered:
        room, level = index[st["room_id"]]
        stt = status(room.get("hours"), at)
        plan_b = st.get("plan_b") or ""
        if stt["state"] in ("break", "closed"):
            plan_b = f"{stt['text']}. {plan_b}".strip()
            warnings.append(f"{room['name']}: {stt['text']}.")
        if inst.get("eservice") and "uslugi.gov.mk" not in plan_b:
            plan_b += " Проверете дали услугата е достапна и на uslugi.gov.mk."
        if st.get("notes"):
            warnings.append(st["notes"])
        if st.get("cost") is None or st.get("where_to_pay"):
            pay = True
        if st["phase"] < 3:
            total += (st.get("minutes") or 0) + abs(level - prev_floor) * 3
            prev_floor = level
        checklist += st["documents"]
        steps.append({
            "order": len(steps) + 1, "task": st["task"], "floor": level, "room": room["name"], "map_node_id": room["id"],
            "documents_needed": st["documents"], "cost": st.get("cost"), "where_to_pay": st.get("where_to_pay"),
            "processing_time": st.get("processing_time"), "open_now": stt["open_now"],
            "step_estimate_minutes": st.get("minutes"), "step_free_route": True,
            "plan_b": plan_b.strip(), "needs_verification": bool(st.get("cost") is None or st["svc"].get("needs_verification") or demo),
        })
    for svc, st in outside:
        checklist += st["documents"]
        steps.append({
            "order": len(steps) + 1, "task": st["task"], "floor": None, "room": st.get("outside", "Надвор од зградата"),
            "map_node_id": None, "documents_needed": st["documents"], "cost": st.get("cost"), "where_to_pay": st.get("where_to_pay"),
            "processing_time": st.get("processing_time"), "open_now": None, "step_estimate_minutes": st.get("minutes"),
            "step_free_route": True, "plan_b": st.get("plan_b", ""), "needs_verification": True,
        })

    if any(s["cost"] is None for s in steps):
        warnings.append("Цената за некои чекори ја нема во податоците. Проверете ја на шалтерот.")
    if pay:
        checklist.append("Готовина или платежна картичка")
    if not inst.get("crowd_data"):
        warnings.append("Проценката на времето е груба: нема податоци за гужви.")
    if demo:
        warnings.append(inst.get("data_note", "Демо податоци — треба да се потврдат."))
    if prefs.get("senior") and len(steps) > 4:
        steps = steps[:4]
        warnings.append("Прикажани се првите 4 чекори. Прашајте на Информации за следните.")

    names = " и ".join(s["name"].lower() for s in matched)
    return {
        "emergency": False, "institution_id": inst["id"],
        "summary": " ".join([f"Ќе завршите: {names} во {inst['name']['mk']}."] + explain),
        "clarifying_questions": list(dict.fromkeys(questions))[:2],
        "pre_visit_checklist": list(dict.fromkeys(checklist)),
        "total_estimate": {"minutes": total or None, "confidence": "low"},
        "route_to_institution": {"mode": mode, "entrance": entrance["name"], "instructions": route_text(inst, mode, entrance, km)},
        "steps": steps, "warnings": list(dict.fromkeys(warnings)), "last_updated": inst.get("last_updated"),
    }
