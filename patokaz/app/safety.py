"""Препознавање итни состојби пред секоја друга обработка (највисок приоритет).

Ова е груба проверка по клучни зборови што секогаш работи, дури и без AI.
Моделот добива иста инструкција во системскиот промпт, па ги фаќа и
формулациите што тука ги нема.
"""
import re

EMERGENCY_PATTERNS = [
    # македонски
    r"болк\w* во град", r"градите ме", r"ме стега во град", r"тешко диш", r"не можам да диш", r"се гушам", r"гуши",
    r"силно крвав", r"крвавењ", r"крвари", r"губ\w* свест", r"изгуби\w* свест", r"онесвест", r"несвест", r"не реагира",
    r"самоповред", r"самоубиств", r"да се убијам", r"да се самоубијам", r"не сакам да живеам",
    r"мозочен удар", r"инфаркт", r"срцев удар", r"конвулзи", r"напад на епилепс", r"отров",
    # албански
    r"dhimbje (në )?gjoks", r"nuk marr frymë", r"s'?marr frymë", r"gjakderdhje", r"humb\w* vetëdij", r"pa vetëdije",
    r"vetëvras", r"të vras veten", r"infarkt", r"goditje në tru",
    # англиски
    r"chest pain", r"can'?t breathe", r"cannot breathe", r"short of breath", r"heavy bleeding", r"bleeding heavily",
    r"unconscious", r"passed out", r"fainted", r"suicid", r"kill myself", r"self[- ]harm", r"hurt myself",
    r"stroke", r"heart attack", r"seizure", r"overdose", r"poison",
]
_RX = re.compile("|".join(EMERGENCY_PATTERNS), re.IGNORECASE)


def is_emergency(text: str) -> bool:
    return bool(_RX.search(text or ""))


def guess_language(text: str, preferred: str = "mk") -> str:
    if re.search(r"[а-шА-Шѓѕјљњќџ]", text or ""):
        return "mk"
    if re.search(r"[ëç]|\b(dhe|nuk|është|më|për|ku)\b", text or "", re.IGNORECASE):
        return "sq"
    if re.search(r"[a-z]", text or "", re.IGNORECASE):
        return "en"
    return preferred


EMERGENCY_TEXT = {
    "mk": {
        "summary": "Ова звучи итно. Веднаш јавете се на 194 (Итна медицинска помош) или 112.",
        "step": "Итна помош — одете директно, без шалтери и редови",
        "route": "Ако ви е лошо, не возете сами. Повикајте 194 или замолете некој да ве донесе до влезот за Итна помош.",
        "warnings": [
            "Не чекајте во редови и не одете на шалтери.",
            "Ако некој е во опасност по живот, останете со него додека не пристигне помош.",
            "Патоказ не дава медицински совети. Слушајте ги упатствата од диспечерот на 194/112.",
        ],
        "plan_b": "Ако не можете да стигнете, јавете се на 194 или 112 и чекајте ја брзата помош.",
    },
    "sq": {
        "summary": "Kjo duket urgjente. Telefononi menjëherë 194 (Ndihma e shpejtë mjekësore) ose 112.",
        "step": "Ndihma e shpejtë — shkoni drejtpërdrejt, pa sportele dhe radhë",
        "route": "Nëse ndiheni keq, mos voziteni vetë. Telefononi 194 ose kërkoni dikë t'ju sjellë te hyrja e Urgjencës.",
        "warnings": [
            "Mos prisni në radhë dhe mos shkoni te sportelet.",
            "Nëse dikush është në rrezik për jetën, qëndroni me të derisa të vijë ndihma.",
            "Patokaz nuk jep këshilla mjekësore. Ndiqni udhëzimet e dispeçerit në 194/112.",
        ],
        "plan_b": "Nëse nuk mund të arrini, telefononi 194 ose 112 dhe prisni ambulancën.",
    },
    "en": {
        "summary": "This sounds urgent. Call 194 (emergency medical service) or 112 right now.",
        "step": "Emergency department — go straight there, no counters or queues",
        "route": "If you feel unwell, do not drive yourself. Call 194 or ask someone to bring you to the Emergency entrance.",
        "warnings": [
            "Do not wait in queues or go to service counters.",
            "If someone's life is in danger, stay with them until help arrives.",
            "Patokaz does not give medical advice. Follow the instructions of the 194/112 dispatcher.",
        ],
        "plan_b": "If you cannot get there, call 194 or 112 and wait for the ambulance.",
    },
}
