import json
from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from app import data
from app.hours import TZ, status
from app.main import app
from app.planner_local import emergency_plan, plan_local
from app.safety import is_emergency
from app.schema import Plan

TUE_0900 = datetime(2026, 12, 8, 9, 0, tzinfo=TZ)
TUE_1015 = datetime(2026, 12, 8, 10, 15, tzinfo=TZ)
SAT_1200 = datetime(2026, 12, 12, 12, 0, tzinfo=TZ)
PREFS = {"language": "mk", "step_free": False, "large_text": False, "senior": False}


@pytest.mark.parametrize("text", ["Имам силна болка во градите", "не можам да дишам", "I think I'm having a heart attack", "kam dhimbje në gjoks", "мислам на самоповредување"])
def test_emergency_detected(text):
    assert is_emergency(text)


@pytest.mark.parametrize("text", ["треба да извадам крв", "сакам нова лична карта", "крвна слика"])
def test_no_false_alarm(text):
    assert not is_emergency(text)


def test_hours():
    h = {"days": [1, 2, 3, 4, 5], "open": "07:00", "close": "15:00", "break": ["10:00", "10:30"]}
    assert status(h, TUE_0900)["state"] == "open"
    assert status(h, TUE_1015)["state"] == "break"
    closed = status(h, SAT_1200)
    assert closed["state"] == "closed" and "понеделник" in closed["text"]


def test_every_room_id_is_unique():
    for inst in data.institutions().values():
        ids = [r["id"] for f in inst["floors"] for r in f["rooms"]]
        assert len(ids) == len(set(ids))
        for svc in inst["services"]:
            for st in svc["steps"]:
                for rid in st["rooms"] + list((st.get("room_by_keyword") or {}).values()):
                    assert rid in ids, (inst["id"], rid)


def test_multi_task_minimises_floors():
    plan = plan_local("Имам упат за кардиолог и треба да извадам крв", "kc-majka-tereza", None, PREFS, TUE_0900)
    Plan.model_validate(plan)
    floors = [s["floor"] for s in plan["steps"]]
    assert floors == sorted(floors), floors  # приземје прво, потоа нагоре, без враќање
    rooms = [s["map_node_id"] for s in plan["steps"]]
    assert "f1_amb102" in rooms and "f0_lab" in rooms
    assert rooms.count("f0_s1") + rooms.count("f0_s2") == 1  # еден прием за двете услуги


def test_unknown_specialist_asks():
    plan = plan_local("имам упат за преглед", "kc-majka-tereza", None, PREFS, TUE_0900)
    assert plan["clarifying_questions"]


def test_step_free_entrance():
    plan = plan_local("нова лична карта", "mvr-skopje", {"lat": 41.99, "lng": 21.43}, {**PREFS, "step_free": True}, TUE_0900)
    assert plan["route_to_institution"]["entrance"] == "Страничен влез со рампа"


def test_missing_price_is_flagged():
    plan = plan_local("нова лична карта", "mvr-skopje", None, PREFS, TUE_0900)
    pay = next(s for s in plan["steps"] if "такса" in s["task"])
    assert pay["cost"] is None and pay["needs_verification"]


def test_emergency_plan_goes_to_er():
    plan = emergency_plan(data.institutions()["kc-majka-tereza"], "mk", None, False)
    assert plan["emergency"] and plan["steps"][0]["map_node_id"] == "f0_er"
    assert "194" in plan["summary"]


def test_api_emergency_skips_ai(monkeypatch):
    client = TestClient(app)
    r = client.post("/api/plan", json={"message": "силно крвавење", "institution_id": "mvr-skopje"})
    body = r.json()
    assert r.status_code == 200 and body["source"] == "safety" and body["plan"]["emergency"]


def test_api_local_mode(monkeypatch):
    monkeypatch.setattr("app.main.MODE", "local")
    client = TestClient(app)
    r = client.post("/api/plan", json={"message": "отпусна листа", "institution_id": "kc-majka-tereza"})
    assert r.status_code == 200
    assert r.json()["plan"]["steps"][0]["map_node_id"] == "f1_s6"
    assert client.get("/api/institutions").json()["institutions"]
    assert client.get("/").status_code == 200


def test_static_build(tmp_path, monkeypatch):
    from tools import build_static
    monkeypatch.setattr(build_static, "OUT", tmp_path / "patokaz.html")
    html = build_static.build().read_text(encoding="utf-8")
    assert "window.PATOKAZ_DATA" in html and "kc-majka-tereza" in html
    assert 'src="app.js"' not in html and "\nimport " not in html
