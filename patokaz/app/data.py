"""Вчитување на податоците за институциите (INSTITUTION_DATA) од data/."""
import json
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"


@lru_cache(maxsize=1)
def institutions() -> dict[str, dict]:
    """Институции со внатрешен план, по id."""
    out = {}
    for path in sorted((DATA_DIR / "institutions").glob("*.json")):
        item = json.loads(path.read_text(encoding="utf-8"))
        out[item["id"]] = item
    return out


@lru_cache(maxsize=1)
def pins() -> list[dict]:
    """Институции на мапата за кои внатрешниот план уште не е внесен."""
    return json.loads((DATA_DIR / "pins.json").read_text(encoding="utf-8"))


def summary(inst: dict) -> dict:
    return {
        "id": inst["id"],
        "type": inst["type"],
        "name": inst["name"],
        "city": inst.get("city"),
        "address": inst.get("address"),
        "coords": inst["coords"],
        "coords_verified": inst.get("coords_verified", False),
        "indoor": True,
        "last_updated": inst.get("last_updated"),
        "data_status": inst.get("data_status"),
        "services": [s["name"] for s in inst.get("services", [])],
    }


def rooms(inst: dict) -> dict[str, tuple[dict, int]]:
    """room_id -> (room, floor level)."""
    return {r["id"]: (r, f["level"]) for f in inst["floors"] for r in f["rooms"]}
