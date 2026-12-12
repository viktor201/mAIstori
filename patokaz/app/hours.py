"""Работно време: дали шалтерот работи сега и кога најдобро да се дојде."""
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

TZ = ZoneInfo("Europe/Skopje")
DAYS = ["понеделник", "вторник", "среда", "четврток", "петок", "сабота", "недела"]
SHORT = ["пон", "вто", "сре", "чет", "пет", "саб", "нед"]


def now() -> datetime:
    return datetime.now(TZ)


def _t(s: str) -> time:
    h, m = s.split(":")
    return time(int(h), int(m))


def describe(hours: dict | None) -> str:
    if not hours:
        return "нема податок"
    if hours.get("always"):
        return "0–24, секој ден"
    days = hours["days"]
    span = f"{SHORT[days[0] - 1]}–{SHORT[days[-1] - 1]}" if days == list(range(days[0], days[-1] + 1)) and len(days) > 1 else ", ".join(SHORT[d - 1] for d in days)
    text = f"{span} {hours['open']}–{hours['close']}"
    if hours.get("break"):
        text += f", пауза {hours['break'][0]}–{hours['break'][1]}"
    return text


def status(hours: dict | None, at: datetime) -> dict:
    """{'open_now': bool|None, 'state': open|break|closed|unknown, 'text': str}"""
    if not hours:
        return {"open_now": None, "state": "unknown", "text": "Нема податок за работно време"}
    if hours.get("always"):
        return {"open_now": True, "state": "open", "text": "Отворено 0–24"}
    t = at.time()
    opens, closes = _t(hours["open"]), _t(hours["close"])
    brk = hours.get("break")
    if at.isoweekday() in hours["days"] and opens <= t < closes:
        if brk and _t(brk[0]) <= t < _t(brk[1]):
            return {"open_now": False, "state": "break", "text": f"Пауза до {brk[1]}"}
        extra = f" (пауза {brk[0]}–{brk[1]})" if brk else ""
        return {"open_now": True, "state": "open", "text": f"Отворено до {hours['close']}{extra}"}
    for i in range(0, 8):
        day = at + timedelta(days=i)
        if day.isoweekday() in hours["days"] and (i > 0 or t < opens):
            when = "денес" if i == 0 else "утре" if i == 1 else f"во {DAYS[day.isoweekday() - 1]}"
            return {"open_now": False, "state": "closed", "text": f"Затворено. Отвора {when} во {hours['open']}"}
    return {"open_now": False, "state": "closed", "text": "Затворено"}
