"""Прави patokaz.html: една страна што се отвора со двоен клик, без сервер.

Ги вградува CSS-от, JavaScript-от и податоците од data/. Страната ги има и почетната
страница и апликацијата; апликацијата се отвора со patokaz.html#app. AI водичот не е вклучен
(клучот за API не смее да биде во страна што секој може да ја симне); наместо него
работи локалниот планер од web/planner.js.

    python tools/build_static.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
OUT = ROOT / "patokaz.html"
# редослед: секој модул доаѓа по оние што ги увезува
MODULES = ["util.js", "i18n.js", "voice.js", "site.js", "layout.js", "indoor.js", "planner.js", "api.js", "app.js"]


def bundle() -> str:
    parts = []
    for name in MODULES:
        code = (WEB / name).read_text(encoding="utf-8")
        code = re.sub(r"^import .*?;\s*$", "", code, flags=re.M)
        code = re.sub(r"^export (?=const|function|async function|let)", "", code, flags=re.M)
        parts.append(f"// ----- {name} -----\n{code.strip()}\n")
    return "\n".join(parts)


def data() -> str:
    institutions = {}
    for path in sorted((ROOT / "data" / "institutions").glob("*.json")):
        item = json.loads(path.read_text(encoding="utf-8"))
        institutions[item["id"]] = item
    pins = json.loads((ROOT / "data" / "pins.json").read_text(encoding="utf-8"))
    return json.dumps({"institutions": institutions, "pins": pins}, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")


def build() -> Path:
    html = (WEB / "index.html").read_text(encoding="utf-8")
    css = (WEB / "styles.css").read_text(encoding="utf-8")
    js = bundle().replace("</script", "<\\/script")
    link = '<link rel="stylesheet" href="styles.css">'
    script = '<script type="module" src="app.js"></script>'
    assert link in html and script in html, "web/index.html е сменет: провери ги link/script таговите"
    html = html.replace(link, f"<style>\n{css}</style>")
    html = html.replace(script, f"<script>window.PATOKAZ_DATA = {data()};</script>\n<script type=\"module\">\n{js}</script>")
    html = html.replace("<head>", "<head>\n<!-- Генерирано со tools/build_static.py. Не менувај рачно: смени ги web/ и data/, па изгради повторно. -->", 1)
    OUT.write_text(html, encoding="utf-8")
    return OUT


if __name__ == "__main__":
    import sys
    sys.stdout.reconfigure(encoding="utf-8")
    print(f"Готово: {build()}")
