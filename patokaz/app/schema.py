"""Форматот на одговорот (JSON) и барањата кон API-то."""
from typing import Literal, Optional

from pydantic import BaseModel, Field


# ---------- Одговор (ист формат како во системскиот промпт) ----------

class TotalEstimate(BaseModel):
    minutes: Optional[int]
    confidence: Literal["low", "medium", "high"]


class RouteToInstitution(BaseModel):
    mode: Literal["walk", "bus", "car"]
    entrance: str
    instructions: str


class Step(BaseModel):
    order: int
    task: str
    floor: Optional[int]
    room: str
    map_node_id: Optional[str]
    documents_needed: list[str]
    cost: Optional[str]
    where_to_pay: Optional[str]
    processing_time: Optional[str]
    open_now: Optional[bool]
    step_estimate_minutes: Optional[int]
    step_free_route: bool
    plan_b: str
    needs_verification: bool


class Plan(BaseModel):
    emergency: bool
    institution_id: Optional[str]
    summary: str
    clarifying_questions: list[str]
    pre_visit_checklist: list[str]
    total_estimate: TotalEstimate
    route_to_institution: Optional[RouteToInstitution]
    steps: list[Step]
    warnings: list[str]
    last_updated: Optional[str]


def _nullable(t: str) -> dict:
    return {"anyOf": [{"type": t}, {"type": "null"}]}


def _obj(props: dict) -> dict:
    return {"type": "object", "properties": props, "required": list(props), "additionalProperties": False}


# JSON Schema за structured outputs (output_config.format) — ги следи моделите погоре.
PLAN_JSON_SCHEMA = _obj({
    "emergency": {"type": "boolean"},
    "institution_id": _nullable("string"),
    "summary": {"type": "string"},
    "clarifying_questions": {"type": "array", "items": {"type": "string"}},
    "pre_visit_checklist": {"type": "array", "items": {"type": "string"}},
    "total_estimate": _obj({
        "minutes": _nullable("integer"),
        "confidence": {"type": "string", "enum": ["low", "medium", "high"]},
    }),
    "route_to_institution": {"anyOf": [_obj({
        "mode": {"type": "string", "enum": ["walk", "bus", "car"]},
        "entrance": {"type": "string"},
        "instructions": {"type": "string"},
    }), {"type": "null"}]},
    "steps": {"type": "array", "items": _obj({
        "order": {"type": "integer"},
        "task": {"type": "string"},
        "floor": _nullable("integer"),
        "room": {"type": "string"},
        "map_node_id": _nullable("string"),
        "documents_needed": {"type": "array", "items": {"type": "string"}},
        "cost": _nullable("string"),
        "where_to_pay": _nullable("string"),
        "processing_time": _nullable("string"),
        "open_now": _nullable("boolean"),
        "step_estimate_minutes": _nullable("integer"),
        "step_free_route": {"type": "boolean"},
        "plan_b": {"type": "string"},
        "needs_verification": {"type": "boolean"},
    })},
    "warnings": {"type": "array", "items": {"type": "string"}},
    "last_updated": _nullable("string"),
})


# ---------- Барање од прелистувачот ----------

class Location(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    label: Optional[str] = Field(default=None, max_length=200)


class Preferences(BaseModel):
    language: Literal["mk", "sq", "en"] = "mk"
    step_free: bool = False
    large_text: bool = False
    senior: bool = False


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=20000)


class PlanRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[Turn] = Field(default_factory=list, max_length=12)
    institution_id: Optional[str] = None
    location: Optional[Location] = None
    preferences: Preferences = Field(default_factory=Preferences)
