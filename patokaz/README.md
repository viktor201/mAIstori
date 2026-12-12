# Патоказ

Веб-апликација која ги води луѓето низ болници и државни институции во Македонија:
од нивниот дом до точниот шалтер или ординација.

- **Прва страна е мапа** (како campusmaps.com): болници, здравствени домови и државни институции на мапа, со листа и пребарување.
- **Внатрешен план** за секоја институција: катови, шалтери, ординации, лифтови, скали, влезови. Рутата се црта по катови.
- **AI водич (Claude)**: корисникот со свои зборови пишува што му треба, а Патоказ враќа чек-листа, чекори, цени, работно време, план Б и рута.
- **Итни состојби пред сè**: ако текстот опишува итна состојба, апликацијата веднаш покажува 194 / 112 и патот до Итна помош, без да чека AI.
- **Пристапност**: рута без скали (само лифт и рампи), поголем текст, едноставен приказ за постари лица. Јазици: македонски, албански, англиски.

## Отвори без инсталација: `patokaz.html`

**[patokaz.html](patokaz.html)** е цела апликација во еден фајл. Симни го (на GitHub: отвори го фајлот,
па копчето „Download raw file“) и отвори го со двоен клик во Chrome, Edge или Firefox. Не треба сервер.

Мапата, внатрешните планови, рутите, итните случаи и пристапноста работат исто. Разликата е што
наместо AI водичот работи **локалниот планер** (клучни зборови, одговори на македонски): клучот за
Claude API не смее да биде во страна што секој може да ја симне. За мапата е потребен интернет.

Фајлот се генерира. Не го менувај рачно: смени ги `web/` или `data/`, па изгради го повторно:

```bash
python tools/build_static.py
```

## Брз старт (со сервер и AI)

Потребно: Python 3.11+.

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env          # Windows: copy .env.example .env
uvicorn app.main:app --reload
```

Отвори http://127.0.0.1:8000

### Claude API

Без клуч апликацијата работи во **локален режим**: планер по клучни зборови, само на македонски.
За вистинскиот AI водич:

```bash
ant auth login        # или стави ANTHROPIC_API_KEY во .env
```

Поставки во `.env`:

| Променлива | Стандардно | Значење |
|---|---|---|
| `ANTHROPIC_API_KEY` | празно | Клуч за Claude API (или `ant auth login`) |
| `PATOKAZ_MODE` | `auto` | `auto`: Claude, а ако не е достапен, локален планер. `claude`: само Claude. `local`: без AI |
| `PATOKAZ_MODEL` | `claude-opus-5-5` | Модел |
| `PATOKAZ_EFFORT` | `medium` | `low` / `medium` / `high` |

Повикот користи structured outputs (JSON шема), па одговорот е секогаш валиден JSON во форматот од промптот.
Вклучен е и серверскиот `fallbacks: "default"`: ако моделот одбие барање, API-то автоматски пробува со резервен модел.

## Структура

```
app/
  main.py            FastAPI: /api/institutions, /api/institutions/{id}, /api/plan + статичен фронтенд
  prompt.py          Системскиот промпт на Патоказ (правила + ПОДАТОЦИ)
  schema.py          JSON формат на одговорот (Pydantic + JSON Schema)
  safety.py          Препознавање итни состојби (mk / sq / en)
  hours.py           Работно време: дали работи сега, кога отвора
  planner_local.py   Планер без AI (резерва и за итни случаи)
  data.py            Вчитување на data/
data/
  institutions/*.json   Институции со внатрешен план (INSTITUTION_DATA)
  pins.json             Институции само на мапата („Планот наскоро“)
web/
  index.html, styles.css
  app.js             Мапа (Leaflet + OpenStreetMap), листа, асистент, резултат
  api.js             Податоци: од серверот (/api) или вградени (patokaz.html)
  planner.js         Локален планер во JavaScript, за patokaz.html (исто како app/planner_local.py)
  util.js
  indoor.js          Граф на зградата, најкраток пат (Dijkstra), цртање на катови во SVG
  i18n.js            Текстови на интерфејсот
tools/
  build_static.py    Го прави patokaz.html
tests/
  test_planner.py
patokaz.html         Генериран, се отвора со двоен клик
```

## API

`POST /api/plan`

```json
{
  "message": "Имам упат за кардиолог и треба да извадам крв",
  "institution_id": "kc-majka-tereza",
  "location": { "lat": 41.99, "lng": 21.42 },
  "preferences": { "language": "mk", "step_free": true, "large_text": false, "senior": false },
  "history": []
}
```

Одговор: `{ "plan": {...}, "source": "claude" | "local" | "safety" }`. `plan` го следи форматот од промптот
(`emergency`, `summary`, `clarifying_questions`, `pre_visit_checklist`, `total_estimate`, `route_to_institution`,
`steps[]`, `warnings`, `last_updated`), со три додатни полиња: `institution_id`, и во секој чекор
`where_to_pay` и `processing_time` (за „трошоци и рокови“).

Серверот проверува секој `map_node_id` што ќе го врати моделот. Ако собата ја нема во податоците,
ја брише од мапата, го означува чекорот со `needs_verification` и додава предупредување.

## Додавање нова институција

1. Направи `data/institutions/<id>.json` (копирај го `kc-majka-tereza.json` како шаблон).
2. Катовите се цртаат на платно 1000 × 560: ходникот е лента по средината, собите се `top` или `bottom`
   со `x` (лево) и `w` (ширина). Скали и лифтови со иста `vgroup` се поврзуваат меѓу катовите.
3. Влезовите имаат `step_free: true/false`. Рутата без скали ги користи само тие со `true`.
4. Работно време: `{"days": [1,2,3,4,5], "open": "07:00", "close": "15:00", "break": ["10:00","10:30"]}`
   (1 = понеделник) или `{"always": true}`.
5. Во `services[].steps[]` наведи соби (`rooms`), документи, цена (`null` ако не е позната), план Б.
6. Избриши ја институцијата од `pins.json` ако била таму. Пушти `pytest`: тестот проверува дали секоја соба што ја спомнуваат услугите постои.

## Важно за податоците

**Распоредите, шалтерите, цените и работното време во `data/` се ДЕМО податоци** (`"data_status": "demo"`),
направени за да се покаже апликацијата. Координатите се приближни (`"coords_verified": false`).
Пред јавна употреба мора да се заменат со потврдени податоци од самите институции.
Апликацијата тоа го кажува на корисникот во секој одговор додека `data_status` е `demo`.

Мапата користи плочки од OpenStreetMap. За поголем сообраќај во продукција користете сопствен
провајдер на плочки, според правилата на OSM: https://operations.osmfoundation.org/policies/tiles/

## Тестови

```bash
pip install -r requirements-dev.txt
pytest
```
