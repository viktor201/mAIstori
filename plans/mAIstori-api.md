# mAIstori — API меѓу frontend и backend

Dec 11, 2026 · @viktor · договор меѓу Б (frontend) и А/В (backend)

Дел од [главниот план](mAIstori-plan.md) · [frontend](mAIstori-frontend.md) · [backend](mAIstori-backend.md) · [прототип](mAIstori-prototip.html)

## Идејата накратко

Нема HTTP сервер — API-то се **5 Python функции** во модулот `backend`, што Streamlit ги повикува директно. Сите враќаат обични `dict` / `list` (може да се зачуваат како JSON).

```python
from backend import kategorii, postapki, postapka, prasaj, pomos, BackendGreska
```

| Екран | Функција | LLM? |
| --- | --- | --- |
| 1 — Почетна (плочки) | `kategorii(jazik)` | не |
| 1 — Почетна (поле за прашање) | `prasaj(tekst, jazik)` | да |
| 2 — Листа | `postapki(kategorija_id, jazik)` | не |
| 3 — Чекори | `postapka(postapka_id, jazik)` | да (кеширано) |
| 4 — Помош (чет) | `pomos(postapka_id, poraka, istorija, jazik)` | да |

## Општи правила

- `jazik` е секогаш `"mk"` или `"en"`. Backend-от ја враќа **сета содржина веќе на тој јазик**; frontend-от не преведува ништо освен своите копчиња и наслови.
- `id`-јата се кратки, со мали латинични букви и цртички (`licna-karta`), исти како имињата на папките во `dokumenti/<kategorija>/<postapka>/`. Не се менуваат.
- Податок што го нема во документите е **`null`**. Frontend-от на негово место пишува „непроверено“ / „not verified“ — така backend-от не мора да знае текст за интерфејсот.
- Листите се веќе подредени како што треба да се прикажат.
- Грешка → функцијата фрла `BackendGreska` (види подолу); никогаш не враќа празен или половичен одговор.

## 1. `kategorii(jazik) -> list[Kategorija]`

Плочките на почетната. Се градат автоматски од папките во `dokumenti/` (секоја папка со `kategorija.json` е една плочка), без LLM — види [backend](mAIstori-backend.md#навигацијата-се-гради-сама-од-папките).

```json
[
  { "id": "izvadi-dokument", "naslov": "Извади документ", "naslov_lista": "Документи", "ikona": "idcard", "broj_postapki": 4 },
  { "id": "plati-kazna", "naslov": "Плати казна", "naslov_lista": "Казни", "ikona": "receipt", "broj_postapki": 2 }
]
```

`naslov` е за плочката, `naslov_lista` за насловот на Екран 2.

`ikona` е име на икона од frontend-от (`idcard`, `receipt`, `car`, `heart`, `globe`, `cap`).

## 2. `postapki(kategorija_id, jazik) -> list[PostapkaKratko]`

Листата на Екран 2. Исто автоматски, од подпапките на категоријата (секоја со `postapka.json`), без LLM.

```json
[
  { "id": "licna-karta", "naslov": "Лична карта", "kategorija": "izvadi-dokument" },
  { "id": "pasos", "naslov": "Пасош", "kategorija": "izvadi-dokument" }
]
```

Непостоечка категорија → `BackendGreska("nepoznato")`.

## 3. `postapka(postapka_id, jazik) -> Postapka`

Екран 3. Чекорите ги составува LLM-от од нашите документи (RAG). Одговорот се **кешира на диск** по `id` + `jazik` (`kes/licna-karta-mk.json`), па вториот пат е веднаш и демото секогаш покажува исто.

```json
{
  "id": "licna-karta",
  "naslov": "Вадење лична карта",
  "opis": "Кратко објаснување за постапката во 1–2 реченици.",
  "cekori": [
    {
      "broj": 2,
      "naslov": "Пополни го барањето",
      "objasnuvanje": "Во полето за име внесете го вашето име…",
      "institucija": "МВР",
      "dokumenti": ["Барање"],
      "taksa": null,
      "nacin": "licno",
      "citat": {
        "zakon": "Закон за личната карта",
        "clen": "член 5",
        "tekst": "Краток извадок од членот…"
      },
      "izvor": { "dokument": "dokumenti/izvadi-dokument/licna-karta/mvr.md", "link": "https://mvr.gov.mk/..." }
    }
  ],
  "sovet": "Одете рано наутро — помалку се чека.",
  "provereno": "2026-12-11"
}
```

| Поле | Тип | Забелешка |
| --- | --- | --- |
| `cekori` | листа | секогаш барем 1 чекор |
| `taksa` | текст или `null` | текст како што е во изворот („500 ден.“), не број |
| `dokumenti` | листа | празна листа = не треба ништо |
| `nacin` | `"onlajn"` / `"licno"` / `"onlajn_ili_licno"` / `null` | frontend-от го преведува во текст |
| `citat` | објект или `null` | `null` ако RAG врз законите не најде член |
| `izvor` | објект | **задолжително** — чекор без извор backend-от не го враќа |
| `sovet`, `opis`, `provereno` | текст или `null` | |

## 4. `prasaj(tekst, jazik) -> OdgovorPrasanje`

Слободното прашање од почетната. Враќа **само каде да оди frontend-от** — чекорите потоа ги зема со `postapka(id)`, па и двата пата (плочка и прашање) го користат истиот кеш.

Три можни одговори, според полето `tip`:

```json
{ "tip": "postapka", "postapka_id": "licna-karta", "kategorija_id": "izvadi-dokument" }
```

```json
{ "tip": "pojasnuvanje", "prasanje": "Која казна сакаш да ја платиш?",
  "opcii": [ { "id": "soobrakjajna", "naslov": "Сообраќајна казна" },
             { "id": "parking", "naslov": "Казна за паркирање" } ] }
```

```json
{ "tip": "ne_pokrivame", "poraka": "Оваа ситуација уште не ја покриваме." }
```

- `pojasnuvanje` → frontend-от го прикажува прашањето и `opcii` како копчиња; клик → `postapka(id)`
- Ако корисникот пишува на друг јазик од избраниот, одговорот може да има и `"jazik": "en"` — frontend-от тогаш го префрла јазикот

## 5. `pomos(postapka_id, poraka, istorija, jazik) -> OdgovorPomos`

Четот на Екран 4. LLM + RAG, само од документите за таа постапка и законите.

```python
istorija = [
  {"uloga": "korisnik", "tekst": "Како да пополнам уплатница?"},
  {"uloga": "asistent", "tekst": "На уплатницата пополнете…"},
]
```

- `istorija` ја чува frontend-от во `st.session_state`, посебно за секоја постапка, и ја праќа цела; backend-от сам одлучува колку последни пораки ќе земе.
- `poraka` не е дел од `istorija` — тоа е новото прашање.

```json
{
  "tekst": "На уплатницата пополнете: примач — …",
  "izvori": [ { "dokument": "dokumenti/izvadi-dokument/licna-karta/uplatnica.md", "link": "https://..." } ],
  "znae": true
}
```

`znae: false` значи дека одговорот го нема во документите; `tekst` тогаш е „Ова не го знам, проверете кај …“ и `izvori` е празна листа.

## Грешки

```python
class BackendGreska(Exception):
    def __init__(self, kod: str, poraka: str | None = None): ...
```

| `kod` | Кога | Што прави frontend-от |
| --- | --- | --- |
| `llm_nedostapen` | моделот не одговара или истече времето | „Обидете се повторно“ + копче |
| `nepoznato` | непостоечко `id` | враќање на почетна |
| `los_odgovor` | LLM-от врати JSON што не одговара на форматот (и по повторен обид) | „Обидете се повторно“ |

## Лажен backend (mock) за паралелна работа

За Б да не чека на А: `backend_mock.py` со **истите 5 функции**, што враќаат однапред напишани одговори (истите податоци како во [прототипот](mAIstori-prototip.html)). Frontend-от бира со една променлива:

```python
import os
if os.getenv("MAISTORI_MOCK") == "1":
    import backend_mock as backend
else:
    import backend
```

Кога А ќе заврши, Б само ја исклучува `MAISTORI_MOCK` — ништо друго не се менува во frontend-от.

## Отворени прашања (за разработка)

- Дали `pomos` да враќа текст дел по дел (streaming, `st.write_stream`) — тогаш `izvori` доаѓаат во посебен повик или на крајот
- Колку долго LLM-от смее да чека пред `llm_nedostapen` (предлог: 30 секунди)
- Дали кешот на `postapka` се брише рачно или при секоја промена на документите
- Дали `postapka` враќа и `kategorija_id`, за копчето „Назад“ кога корисникот дошол од прашање
