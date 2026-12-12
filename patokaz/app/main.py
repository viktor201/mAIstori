"""Патоказ — FastAPI сервер: статичен фронтенд + /api за мапата и планот."""
import json
import logging
import os
import sys
from pathlib import Path

import anthropic
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from . import data
from .hours import describe, now, status
from .planner_local import emergency_plan, haversine_km, nearest_emergency, plan_local
from .prompt import build_system
from .safety import guess_language, is_emergency
from .schema import PLAN_JSON_SCHEMA, Plan, PlanRequest

load_dotenv()
for _stream in (sys.stdout, sys.stderr):  # кирилица во логовите и на Windows конзола
    try:
        _stream.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass
log = logging.getLogger("patokaz")
logging.basicConfig(level=logging.INFO)

MODEL = os.getenv("PATOKAZ_MODEL", "claude-opus-5-5")
EFFORT = os.getenv("PATOKAZ_EFFORT", "medium")
MODE = os.getenv("PATOKAZ_MODE", "auto")  # auto | claude | local
WEB_DIR = Path(__file__).resolve().parent.parent / "web"

app = FastAPI(title="Патоказ")
_client: anthropic.AsyncAnthropic | None = None


def client() -> anthropic.AsyncAnthropic:
    global _client
    if _client is None:
        _client = anthropic.AsyncAnthropic()  # ANTHROPIC_API_KEY или профил од `ant auth login`
    return _client


@app.get("/api/institutions")
def list_institutions():
    return {"institutions": [data.summary(i) for i in data.institutions().values()], "pins": data.pins()}


@app.get("/api/institutions/{inst_id}")
def get_institution(inst_id: str):
    inst = data.institutions().get(inst_id)
    if not inst:
        raise HTTPException(404, "Нема внатрешен план за оваа институција.")
    at = now()
    enriched = json.loads(json.dumps(inst))
    for floor in enriched["floors"]:
        for room in floor["rooms"]:
            room["hours_text"] = describe(room.get("hours"))
            room["status"] = status(room.get("hours"), at)
    return enriched


def _context(req: PlanRequest, at):
    insts = data.institutions()
    chosen = [insts[req.institution_id]] if req.institution_id in insts else list(insts.values())
    room_status = {
        i["id"]: {r["id"]: status(r.get("hours"), at)["text"] for f in i["floors"] for r in f["rooms"] if r.get("hours")}
        for i in chosen
    }
    loc = None
    if req.location:
        loc = req.location.model_dump()
        loc["distance_km"] = {i["id"]: round(haversine_km((loc["lat"], loc["lng"]), i["coords"]), 2) for i in chosen}
    return chosen, room_status, loc


def _check_nodes(plan: dict) -> dict:
    """Не дозволува измислени соби: map_node_id мора да постои во податоците."""
    inst = data.institutions().get(plan.get("institution_id") or "")
    known = data.rooms(inst) if inst else {}
    for step in plan["steps"]:
        node = step.get("map_node_id")
        if node and node not in known:
            step["map_node_id"] = None
            step["needs_verification"] = True
            plan["warnings"].append(f"Локацијата за „{step['task']}“ ја нема во податоците. Прашајте на Информации.")
        elif node:
            step["floor"] = known[node][1]
    return plan


async def ask_claude(req: PlanRequest, at) -> dict:
    chosen, room_status, loc = _context(req, at)
    system = build_system(
        institution_data=chosen if len(chosen) > 1 else chosen[0],
        room_status=room_status,
        user_location=loc or "непозната (корисникот не ја сподели локацијата)",
        current_time=at.strftime("%Y-%m-%d %H:%M, %A (Europe/Skopje)"),
        user_preferences=req.preferences.model_dump(),
    )
    messages = [t.model_dump() for t in req.history] + [{"role": "user", "content": req.message}]
    response = await client().beta.messages.create(
        model=MODEL,
        max_tokens=16000,
        system=system,
        messages=messages,
        thinking={"type": "adaptive"},
        output_config={"effort": EFFORT, "format": {"type": "json_schema", "schema": PLAN_JSON_SCHEMA}},
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
    )
    if response.stop_reason == "refusal":
        raise RuntimeError("refusal")
    if response.stop_reason == "max_tokens":
        raise RuntimeError("max_tokens")
    text = next(b.text for b in response.content if b.type == "text")
    plan = Plan.model_validate_json(text).model_dump()
    return _check_nodes(plan)


@app.post("/api/plan")
async def make_plan(req: PlanRequest):
    at = now()
    prefs = req.preferences.model_dump()
    lang = guess_language(req.message, req.preferences.language)
    loc = req.location.model_dump() if req.location else None

    # 1) Безбедност пред сè: итна состојба не чека на моделот.
    if is_emergency(req.message):
        insts = data.institutions()
        inst = insts.get(req.institution_id or "")
        if not inst or not inst.get("emergency"):
            inst = nearest_emergency(loc)
        return {"plan": emergency_plan(inst, lang, loc, req.preferences.step_free), "source": "safety"}

    # 2) Claude, со локален планер како резерва.
    if MODE != "local":
        try:
            return {"plan": await ask_claude(req, at), "source": "claude", "model": MODEL}
        except anthropic.AuthenticationError:
            log.warning("Нема валиден клуч за Claude API — локален планер.")
        except anthropic.RateLimitError:
            log.warning("Rate limit кај Claude API — локален планер.")
        except anthropic.APIStatusError as e:
            log.warning("Claude API грешка %s — локален планер.", e.status_code)
        except anthropic.APIConnectionError:
            log.warning("Нема врска со Claude API — локален планер.")
        except (ValidationError, StopIteration, RuntimeError, TypeError) as e:
            log.warning("Неупотреблив одговор од моделот (%s) — локален планер.", e)
        if MODE == "claude":
            raise HTTPException(503, "Асистентот моментално не е достапен. Обидете се повторно.")

    plan = plan_local(req.message, req.institution_id, loc, prefs, at)
    if lang != "mk":
        plan["warnings"].insert(0, {"sq": "Pa lidhje me AI: përgjigjja është në maqedonisht.", "en": "Offline mode: this answer is in Macedonian."}[lang])
    return {"plan": plan, "source": "local"}


@app.get("/app", include_in_schema=False)
def app_page():
    """Апликацијата е на /app; истата страна ја содржи и почетната (рутирањето е во web/site.js)."""
    return FileResponse(WEB_DIR / "index.html")


@app.get("/app/", include_in_schema=False)
def app_page_slash():
    return RedirectResponse("/app")


app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="web")
