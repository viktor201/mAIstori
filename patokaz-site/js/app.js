// EveryStep: логика на апликацијата (мапа, кампус, планер, глас).
{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("patokaz:" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("patokaz:" + k, JSON.stringify(v)); } catch {} },
};
const desktop = () => matchMedia("(min-width: 901px)").matches;
// Отворена од почетната веб-страница: почни одново, од „Почетна“. Се бришат изборите од претходната
// посета (место, влез, текст, локација, сателит, мени); јазикот и поставките остануваат.
if (store.get("fresh", false)) ["fresh", "place", "gate", "draft", "me", "sat", "sideClosed"].forEach((k) => { try { localStorage.removeItem("patokaz:" + k); } catch {} });

// ---------- текстови ----------
const T = {
  mk: {
    navHome: "Почетна", navMap: "Мапа", navIn: "Внатре", navSet: "Поставки", sos: "Итна помош", change: "Смени",
    ask: "Што треба да завршите?", askPh: "На пр. имам упат за кардиолог", mic: "Кажи со глас", go: "Најди пат",
    hint: "Допрете го микрофонот и кажете што ви треба, или изберете подолу.", thinking: "Го барам патот…",
    showRoute: "Покажи го патот", listen: "Слушај", stop: "Стоп", next: "Следен", prev: "Претходен",
    min: "мин", steps: "чекори", total: "вкупно, приближно", bring: "Понесете", copy: "Копирај ја листата", copied: "Копирано",
    more: "Повеќе", notes: "Важно да знаете", open: "Отворено", closed: "Затворено", emergency: "Итен случај", call: "Јавете се веднаш",
    getThere: "До таму", gmaps: "Насоки во Google Maps", ground: "Приземје", basement: "Подрум", floor: "Кат", room: "Соба", bld: "Зграда",
    cost: "Цена", pay: "Плаќање", proc: "Рок", planB: "Ако не успее", demo: "Примерни податоци",
    inEmpty: "За ова место сè уште нема внатрешен план.", choose: "Избери место", roomPh: "Барај одделение или шалтер",
    noRes: "Нема резултат. Пробајте со други зборови.", err: "Нешто не успеа. Пробајте повторно.",
    dirHere: "Насоки до тука", seeIn: "Види внатре", allMk: "Цела Македонија", pick: "Избери го ова место",
    locSet: "Локацијата е поставена.", locFail: "Локацијата не е достапна. Допрете на мапата каде сте.",
    tilesFail: "Позадината на мапата не се вчита. Пиновите и насоките сепак работат.",
    listening: "Ве слушам…", heard: "Дали рековте:", doIt: "Да, изврши", again: "Повтори", cancel: "Откажи", done: "Готово",
    auto: (n) => `Извршувам за ${n}…`,
    micDenied: "Микрофонот е блокиран. Дозволете го во прелистувачот, или напишете го прашањето.",
    micNone: "Гласовниот внес не работи на овој уред. Напишете го прашањето.",
    micNothing: "Не ве слушнав. Допрете го микрофонот и зборувајте поблиску.",
    speakNow: "Зборувајте. Ќе застанам кога ќе замолкнете.", recognizing: "Препознавам…", aiSttFail: "Не успеав да го препознаам говорот. Обидете се повторно или напишете.", assistant: "Асистент", vAi: "Се користи AI глас (OmniVoice).", aiVoice: "AI глас (OmniVoice)",
    hintAi: "Кажете или напишете што ви треба, или прашајте нешто. Асистентот ќе ве разбере.",
    translating: "Преведувам…", notTranslated: "Насоките не можеа да се преведат.", rStep: "Чекор", rBring: "Понесете", rCall: "Јавете се на 194 или 112.",
    aiKey: "AI клуч (LiteLLM)", save: "Зачувај", remove: "Избриши го клучот", aiKeyNote: "Клучот се чува само на овој уред и не се праќа никаде освен до AI серверот.", aiKeyOk: "Клучот е зачуван. AI е вклучен.", aiKeyBad: "Клучот не е прифатен. Проверете го.", aiKeyGone: "Клучот е избришан.", aiKeyProxy: "Сајтот веќе користи посреден сервер, па клучот не е потребен.",
    setTitle: "Поставки", lang: "Јазик", vOut: "Читај ги насоките на глас", vRate: "Брзина на читање", vSel: "Глас", autoV: "Автоматски",
    hands: "Рака-слободно: изврши веднаш по говорот", large: "Поголем текст", stepFree: "Без скали (лифт и рампи)",
    test: "Пробај го гласот", testText: "Здраво! Јас сум EveryStep. Ќе ве водам до вистинскиот шалтер.",
    vMk: "Овој уред има македонски глас.", vClaude: "За македонски се користи Claude глас.",
    vFb: (n) => `Овој уред нема македонски глас. Се користи резервен глас: ${n}.`, vNone: "На овој уред нема македонски глас. Отворете го сајтот во Microsoft Edge, кој има македонски глас.",
    hNone: "нема податок", hAlways: "0–24, секој ден", hEvery: "секој ден", hBreak: "пауза", sNone: "Нема податок за работно време", sAlways: "Отворено 0–24",
    sBreakTill: (x) => `Пауза до ${x}`, sClosesIn: (m) => `Затвора за ${m} мин`, sOpenTill: (x) => `Отворено до ${x}`, sClosedOpens: (w, x) => `Затворено. Отвора ${w} во ${x}`,
    today: "денес", tomorrow: "утре", onDay: (d) => `во ${d}`, sClosed: "Затворено",
    days: ["понеделник", "вторник", "среда", "четврток", "петок", "сабота", "недела"], short: ["пон", "вто", "сре", "чет", "пет", "саб", "нед"],
    walkF: (min, m) => `~${min} мин пеш, ${m} м`, roomsSample: "Просториите и шалтерите се примерни. Служат само за да се покаже дали е отворено или зафатено.",
    fromLbl: "Од каде доаѓате?", fromAuto: "Најблизок влез", fromMe: "Мојата локација", toLbl: "Каде одите?", toPh: "Изберете одделение…", startAt: (g) => `Почеток: ${g}`,
    live: "Следи ме", liveOn: (a) => `Ве следам · точност ±${a} м`, liveWait: "Ја барам вашата локација…", liveWeak: (a) => `Слаб GPS сигнал (±${a} м). Чекам подобар…`,
    sideHide: "Скриј го менито", sideShow: "Отвори го менито",
    sat: "Сателитски приказ", satOff: "Обична мапа", satAttr: "Снимка: Esri, Maxar, Earthstar Geographics",
    recenter: "Центрирај", liveStop: "Стоп", liveOff: "Следењето е запрено.",
    geoDenied: "Пристапот до локацијата е одбиен. Дозволете го во поставките на прелистувачот.", geoOff: "Локацијата не е достапна. Вклучете ја локацијата (GPS) на уредот.",
    geoTimeout: "Локацијата доцни. Сè уште пробувам…", geoNone: "Овој прелистувач не може да ја следи локацијата.", geoHttps: "Следењето на локацијата бара безбедна врска (HTTPS).",
    outCampus: "Вие сте надвор од кампусот, па ве прикажувам на мапата на Македонија.",
    places: "Места", search: "Барај место или град", indoor: "Внатрешен план", soon: "Наскоро",
    lift: "Лифт", stairs: "Скали", entr: "ВЛЕЗ", openCount: (a, b) => `${a} од ${b} шалтери отворени`, noFloors: "Нема податоци за внатрешноста.",
    you: "Вие сте тука", noVoiceYet: "Сè уште нема насоки за читање.", soonPlace: "За ова место планот е наскоро. Засега изберете Клинички центар „Мајка Тереза“.",
    tiles: { hospital: [["Кардиолог", "heart", "Имам упат за кардиолог"], ["Вадење крв", "drop", "Треба да извадам крв"], ["Рендген", "bone", "Треба да снимам рендген"], ["Отпусна листа", "doc", "Ми треба отпусна листа"], ["Закажи контрола", "cal", "Треба да закажам контрола"], ["Аптека", "pill", "Каде е аптеката"], ["Давање крв", "drop", "Сакам да дадам крв"], ["Паркинг", "car", "Каде да паркирам"]],
             administration: [["Лична карта", "id", "Сакам нова лична карта"], ["Пасош", "book", "Ми треба нов пасош"], ["Возачка", "car", "Треба да ја продолжам возачката"], ["Нова адреса", "home", "Пријава на нова адреса"], ["Уверение", "doc", "Ми треба уверение за државјанство"], ["Регистрација", "car", "Регистрација на возило"]] },
  },
  sq: {
    navHome: "Kreu", navMap: "Harta", navIn: "Brenda", navSet: "Cilësimet", sos: "Urgjenca", change: "Ndrysho",
    ask: "Çfarë duhet të kryeni?", askPh: "P.sh. kam udhëzim për kardiolog", mic: "Fol me zë", go: "Gjej rrugën",
    hint: "Prekni mikrofonin dhe thoni çfarë ju duhet, ose zgjidhni më poshtë.", thinking: "Po kërkoj rrugën…",
    showRoute: "Trego rrugën", listen: "Dëgjo", stop: "Ndal", next: "Tjetri", prev: "I mëparshmi",
    min: "min", steps: "hapa", total: "gjithsej, përafërsisht", bring: "Merrni me vete", copy: "Kopjo listën", copied: "U kopjua",
    more: "Më shumë", notes: "Mirë të dini", open: "Hapur", closed: "Mbyllur", emergency: "Rast urgjent", call: "Telefononi menjëherë",
    getThere: "Si të arrini", gmaps: "Udhëzime në Google Maps", ground: "Përdhesa", basement: "Bodrumi", floor: "Kati", room: "Dhoma", bld: "Ndërtesa",
    cost: "Çmimi", pay: "Pagesa", proc: "Afati", planB: "Nëse nuk ia dilni", demo: "Të dhëna shembull",
    inEmpty: "Për këtë vend ende nuk ka plan të brendshëm.", choose: "Zgjidh vendin", roomPh: "Kërko repart ose sportel",
    noRes: "Asnjë rezultat. Provoni me fjalë të tjera.", err: "Diçka nuk shkoi. Provoni përsëri.",
    dirHere: "Udhëzime deri këtu", seeIn: "Shiko brenda", allMk: "Gjithë Maqedonia", pick: "Zgjidh këtë vend",
    locSet: "Vendndodhja u caktua.", locFail: "Vendndodhja nuk është e disponueshme. Prekni hartën ku jeni.",
    tilesFail: "Sfondi i hartës nuk u ngarkua. Shenjat dhe udhëzimet funksionojnë.",
    listening: "Po ju dëgjoj…", heard: "A thatë:", doIt: "Po, vazhdo", again: "Përsërit", cancel: "Anulo", done: "Gati",
    auto: (n) => `Vazhdoj pas ${n}…`,
    micDenied: "Mikrofoni është i bllokuar. Lejojeni në shfletues ose shkruani pyetjen.",
    micNone: "Futja me zë nuk punon në këtë pajisje. Shkruani pyetjen.",
    micNothing: "Nuk ju dëgjova. Prekni mikrofonin dhe flisni më afër.",
    speakNow: "Flisni. Do të ndalem kur të heshtni.", recognizing: "Po e njoh…", aiSttFail: "Nuk arrita ta njoh të folurën. Provoni përsëri ose shkruani.", assistant: "Asistenti", vAi: "Përdoret zë AI (OmniVoice).", aiVoice: "Zë AI (OmniVoice)",
    hintAi: "Thoni ose shkruani çfarë ju duhet, ose bëni një pyetje. Asistenti do t'ju kuptojë.",
    translating: "Po përkthej…", notTranslated: "Udhëzimet nuk u përkthyen dot, prandaj janë në maqedonisht.", rStep: "Hapi", rBring: "Merrni me vete", rCall: "Telefononi 194 ose 112.",
    aiKey: "Çelësi AI (LiteLLM)", save: "Ruaj", remove: "Fshije çelësin", aiKeyNote: "Çelësi ruhet vetëm në këtë pajisje dhe dërgohet vetëm te serveri AI.", aiKeyOk: "Çelësi u ruajt. AI është aktiv.", aiKeyBad: "Çelësi nuk u pranua. Kontrollojeni.", aiKeyGone: "Çelësi u fshi.", aiKeyProxy: "Faqja përdor tashmë një server ndërmjetës, ndaj çelësi nuk nevojitet.",
    setTitle: "Cilësimet", lang: "Gjuha", vOut: "Lexo udhëzimet me zë", vRate: "Shpejtësia e leximit", vSel: "Zëri", autoV: "Automatik",
    hands: "Pa duar: vazhdo menjëherë pas të folurit", large: "Tekst më i madh", stepFree: "Pa shkallë (ashensor dhe rampa)",
    test: "Provo zërin", testText: "Përshëndetje! Unë jam EveryStep. Do t'ju çoj te sporteli i duhur.",
    vMk: "Kjo pajisje ka zë maqedonas.", vClaude: "Për maqedonisht përdoret zëri i Claude.",
    vFb: (n) => `Kjo pajisje nuk ka zë maqedonas. Përdoret zë rezervë: ${n}.`, vNone: "Kjo pajisje nuk ka zë maqedonas. Hapeni faqen në Microsoft Edge, që ka zë maqedonas.",
    hNone: "pa të dhëna", hAlways: "0–24, çdo ditë", hEvery: "çdo ditë", hBreak: "pushim", sNone: "Nuk ka të dhëna për orarin", sAlways: "Hapur 0–24",
    sBreakTill: (x) => `Pushim deri në ${x}`, sClosesIn: (m) => `Mbyllet për ${m} min`, sOpenTill: (x) => `Hapur deri në ${x}`, sClosedOpens: (w, x) => `Mbyllur. Hapet ${w} në ${x}`,
    today: "sot", tomorrow: "nesër", onDay: (d) => `të ${d}`, sClosed: "Mbyllur",
    days: ["hënën", "martën", "mërkurën", "enjten", "premten", "shtunën", "dielën"], short: ["Hën", "Mar", "Mër", "Enj", "Pre", "Sht", "Die"],
    walkF: (min, m) => `~${min} min në këmbë, ${m} m`, roomsSample: "Dhomat dhe sportelet janë shembuj. Shërbejnë vetëm për të treguar nëse është hapur apo e zënë.",
    fromLbl: "Nga vini?", fromAuto: "Hyrja më e afërt", fromMe: "Vendndodhja ime", toLbl: "Ku po shkoni?", toPh: "Zgjidhni repartin…", startAt: (g) => `Fillimi: ${g}`,
    live: "Më ndiq", liveOn: (a) => `Po ju ndjek · saktësia ±${a} m`, liveWait: "Po kërkoj vendndodhjen tuaj…", liveWeak: (a) => `Sinjal i dobët GPS (±${a} m). Pres një më të mirë…`,
    sideHide: "Fshih menynë", sideShow: "Hap menynë",
    sat: "Pamje satelitore", satOff: "Harta e zakonshme", satAttr: "Imazh: Esri, Maxar, Earthstar Geographics",
    recenter: "Përqendro", liveStop: "Ndal", liveOff: "Ndjekja u ndal.",
    geoDenied: "Qasja te vendndodhja u refuzua. Lejojeni në cilësimet e shfletuesit.", geoOff: "Vendndodhja nuk është e disponueshme. Aktivizoni vendndodhjen (GPS) e pajisjes.",
    geoTimeout: "Vendndodhja po vonon. Ende po provoj…", geoNone: "Ky shfletues nuk mund ta ndjekë vendndodhjen.", geoHttps: "Ndjekja e vendndodhjes kërkon lidhje të sigurt (HTTPS).",
    outCampus: "Jeni jashtë kampusit, prandaj ju tregoj në hartën e Maqedonisë.",
    places: "Vendet", search: "Kërko vend ose qytet", indoor: "Plan i brendshëm", soon: "Së shpejti",
    lift: "Ashensor", stairs: "Shkallë", entr: "HYRJA", openCount: (a, b) => `${a} nga ${b} sportele hapur`, noFloors: "Nuk ka të dhëna për brendësinë.",
    you: "Ju jeni këtu", noVoiceYet: "Ende nuk ka udhëzime për lexim.", soonPlace: "Plani për këtë vend vjen së shpejti. Tani për tani zgjidhni Qendrën Klinike „Nënë Tereza“.",
    tiles: { hospital: [["Kardiolog", "heart", "Kam udhëzim për kardiolog"], ["Gjak për analiza", "drop", "Duhet të jap gjak për analiza"], ["Rentgen", "bone", "Duhet të bëj rentgen"], ["Fletëdalja", "doc", "Më duhet fletëdalja"], ["Kontroll", "cal", "Duhet të caktoj kontroll"], ["Barnatorja", "pill", "Ku është barnatorja"], ["Dhuro gjak", "drop", "Dua të dhuroj gjak"], ["Parkingu", "car", "Ku të parkoj"]],
             administration: [["Letërnjoftim", "id", "Dua letërnjoftim të ri"], ["Pasaportë", "book", "Më duhet pasaportë e re"], ["Patentë", "car", "Duhet të vazhdoj patentën"], ["Adresë e re", "home", "Regjistrim i adresës së re"], ["Certifikatë", "doc", "Më duhet certifikatë shtetësie"], ["Regjistrim", "car", "Regjistrim i automjetit"]] },
  },
  en: {
    navHome: "Home", navMap: "Map", navIn: "Inside", navSet: "Settings", sos: "Emergency", change: "Change",
    ask: "What do you need to get done?", askPh: "E.g. I have a referral to a cardiologist", mic: "Speak", go: "Find the way",
    hint: "Tap the microphone and say what you need, or pick below.", thinking: "Finding your way…",
    showRoute: "Show the route", listen: "Listen", stop: "Stop", next: "Next", prev: "Previous",
    min: "min", steps: "steps", total: "in total, roughly", bring: "Bring", copy: "Copy the list", copied: "Copied",
    more: "More", notes: "Good to know", open: "Open", closed: "Closed", emergency: "Emergency", call: "Call now",
    getThere: "Getting there", gmaps: "Directions in Google Maps", ground: "Ground floor", basement: "Basement", floor: "Floor", room: "Room", bld: "Building",
    cost: "Cost", pay: "Payment", proc: "Processing time", planB: "If it doesn't work", demo: "Sample data",
    inEmpty: "There is no indoor plan for this place yet.", choose: "Choose a place", roomPh: "Search a department or counter",
    noRes: "No results. Try other words.", err: "Something went wrong. Please try again.",
    dirHere: "Directions here", seeIn: "See inside", allMk: "All of North Macedonia", pick: "Choose this place",
    locSet: "Location set.", locFail: "Location is not available. Tap the map where you are.",
    tilesFail: "The map background did not load. Pins and directions still work.",
    listening: "Listening…", heard: "Did you say:", doIt: "Yes, go", again: "Try again", cancel: "Cancel", done: "Done",
    auto: (n) => `Going in ${n}…`,
    micDenied: "The microphone is blocked. Allow it in your browser, or type your question.",
    micNone: "Voice input doesn't work on this device. Please type your question.",
    micNothing: "I didn't hear you. Tap the microphone and speak closer.",
    speakNow: "Speak now. I'll stop when you go quiet.", recognizing: "Recognizing…", aiSttFail: "I couldn't recognize the speech. Try again or type.", assistant: "Assistant", vAi: "An AI voice (OmniVoice) is used.", aiVoice: "AI voice (OmniVoice)",
    hintAi: "Say or type what you need, or ask a question. The assistant will understand.",
    translating: "Translating…", notTranslated: "The directions could not be translated, so they are in Macedonian.", rStep: "Step", rBring: "Bring", rCall: "Call 194 or 112.",
    aiKey: "AI key (LiteLLM)", save: "Save", remove: "Remove the key", aiKeyNote: "The key is stored only on this device and is sent only to the AI server.", aiKeyOk: "Key saved. AI is on.", aiKeyBad: "The key was not accepted. Please check it.", aiKeyGone: "Key removed.", aiKeyProxy: "This site already uses a proxy server, so no key is needed.",
    setTitle: "Settings", lang: "Language", vOut: "Read directions aloud", vRate: "Reading speed", vSel: "Voice", autoV: "Automatic",
    hands: "Hands-free: go right after speaking", large: "Larger text", stepFree: "Step-free (lifts and ramps)",
    test: "Test the voice", testText: "Hello! I am EveryStep. I will guide you to the right counter.",
    vMk: "This device has a Macedonian voice.", vClaude: "A Claude voice is used for Macedonian.",
    vFb: (n) => `This device has no Macedonian voice. Using a fallback voice: ${n}.`, vNone: "This device has no Macedonian voice. Open the site in Microsoft Edge, which has one.",
    hNone: "no data", hAlways: "24/7", hEvery: "every day", hBreak: "break", sNone: "No opening-hours data", sAlways: "Open 24/7",
    sBreakTill: (x) => `Break until ${x}`, sClosesIn: (m) => `Closes in ${m} min`, sOpenTill: (x) => `Open until ${x}`, sClosedOpens: (w, x) => `Closed. Opens ${w} at ${x}`,
    today: "today", tomorrow: "tomorrow", onDay: (d) => `on ${d}`, sClosed: "Closed",
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], short: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    walkF: (min, m) => `~${min} min walk, ${m} m`, roomsSample: "The rooms and counters are samples. They only show whether a place is open or busy.",
    fromLbl: "Where are you coming from?", fromAuto: "Nearest entrance", fromMe: "My location", toLbl: "Where are you going?", toPh: "Choose a department…", startAt: (g) => `Start: ${g}`,
    live: "Follow me", liveOn: (a) => `Following you · accuracy ±${a} m`, liveWait: "Finding your location…", liveWeak: (a) => `Weak GPS signal (±${a} m). Waiting for a better one…`,
    sideHide: "Hide the menu", sideShow: "Open the menu",
    sat: "Satellite view", satOff: "Regular map", satAttr: "Imagery: Esri, Maxar, Earthstar Geographics",
    recenter: "Re-center", liveStop: "Stop", liveOff: "Tracking stopped.",
    geoDenied: "Location access was denied. Allow it in your browser settings.", geoOff: "Location is not available. Turn on location (GPS) on your device.",
    geoTimeout: "Location is taking a while. Still trying…", geoNone: "This browser can't track your location.", geoHttps: "Location tracking needs a secure connection (HTTPS).",
    outCampus: "You are outside the campus, so you are shown on the map of North Macedonia.",
    places: "Places", search: "Search a place or city", indoor: "Indoor plan", soon: "Coming soon",
    lift: "Lift", stairs: "Stairs", entr: "ENTRY", openCount: (a, b) => `${a} of ${b} counters open`, noFloors: "No indoor data.",
    you: "You are here", noVoiceYet: "No directions to read yet.", soonPlace: "The plan for this place is coming soon. For now, choose the Mother Teresa Clinical Center.",
    tiles: { hospital: [["Cardiologist", "heart", "I have a referral to a cardiologist"], ["Blood test", "drop", "I need a blood test"], ["X-ray", "bone", "I need an x-ray"], ["Discharge letter", "doc", "I need my discharge letter"], ["Follow-up", "cal", "I need to schedule a follow-up"], ["Pharmacy", "pill", "Where is the pharmacy"], ["Donate blood", "drop", "I want to donate blood"], ["Parking", "car", "Where can I park"]],
             administration: [["ID card", "id", "I need a new ID card"], ["Passport", "book", "I need a new passport"], ["Driving licence", "car", "I need to renew my driving licence"], ["New address", "home", "Register a new address"], ["Certificate", "doc", "I need a citizenship certificate"], ["Vehicle", "car", "Vehicle registration"]] },
  },
};

// ---------- податоци ----------
const PD = window.PATOKAZ_DATA;
const CR = window.PATOKAZ_CAMPUS;
const CFG = window.PATOKAZ_CONFIG || {};
const INSTS = PD.institutions;
const HRS = (s) => { if (s === "A") return { always: true }; const [d, o, c] = s.split(" "); return { days: [...d].map((x) => Number(x) || 7).sort((a, b) => a - b), open: o, close: c }; };
const CB = {};
const BUILDINGS = CR.b.map(([id, number, name, short, kind, poly, ent, node, floors]) => (CB[id] = {
  id, number, name, short, kind, poly, ent, node,
  floors: floors.map(([level, units]) => ({ level, units: units.map(([name, room, ctrs]) => ({ name, room, ctrs: ctrs.map(([id, name, h, price]) => ({ id, name, hours: HRS(h), price: price || null })) })) })),
}));
const NODE = {};
CR.nodes.forEach(([id, x, y, gate, lat, lng]) => (NODE[id] = { id, p: [x, y], gate: gate || null, lat, lng }));
const GATES = Object.values(NODE).filter((n) => n.gate);
const ADJ = {};
CR.edges.split(" ").forEach((e) => { const [a, b] = e.split("-"), d = Math.hypot(NODE[a].p[0] - NODE[b].p[0], NODE[a].p[1] - NODE[b].p[1]); (ADJ[a] ||= []).push([b, d]); (ADJ[b] ||= []).push([a, d]); });
const CTR = {};
BUILDINGS.forEach((b) => b.floors.forEach((f) => f.units.forEach((u, ui) => u.ctrs.forEach((c) => (CTR[c.id] = { c, b, f, u, ui })))));
const CW = CR.W, CH = CR.H, MPP = CR.mpp;

// ---------- преводи на имињата во кампусот (js/i18n-campus.js) ----------
const CI = window.EVERYSTEP_CAMPUS_I18N || {};
// tx(„Шалтер 2 – прием“, "en") → „Counter 2 – admission“. Без превод: оригиналот.
function tx(s, lang) {
  if (!s || !lang || lang === "mk") return s;
  const d = CI[lang] || {};
  if (d[s]) return d[s];
  const part = (x) => { if (d[x]) return d[x]; const m = x.match(/^(.+?) (\d+)$/); return m && d[m[1]] ? `${d[m[1]]} ${m[2]}` : x; };
  return s.includes(" – ") ? s.split(" – ").map(part).join(" – ") : part(s);
}
const txPrice = (s, lang) => (!s || lang === "mk" ? s : (CI.price?.[lang] || []).reduce((a, [k, v]) => a.split(k).join(v), s));
const gateName = (id, lang, short) => { const g = tx(NODE[id]?.gate || "", lang); return short ? g.split(" – ")[0] : g; };

// ---------- време и работно време ----------
const hm = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
function skopjeNow(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Skopje", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(date).map((x) => [x.type, x.value]));
  return { day: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(p.weekday) + 1, min: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}
// Работното време на јазикот lang (стандардно македонски, како во податоците).
function describeHours(h, lang = "mk") {
  const L_ = T[lang], SH = L_.short;
  if (!h) return L_.hNone;
  if (h.always) return L_.hAlways;
  const d = h.days, run = d.length > 1 && d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  let s = `${d.length === 7 ? L_.hEvery : run ? `${SH[d[0] - 1]}–${SH[d[d.length - 1] - 1]}` : d.map((x) => SH[x - 1]).join(", ")} ${h.open}–${h.close}`;
  if (h.break) s += `, ${L_.hBreak} ${h.break[0]}–${h.break[1]}`;
  return s;
}
function hoursStatus(h, now = skopjeNow(), lang = "mk") {
  const L_ = T[lang];
  if (!h) return { open_now: null, state: "unknown", text: L_.sNone };
  if (h.always) return { open_now: true, state: "open", text: L_.sAlways };
  const o = hm(h.open), c = hm(h.close), b = h.break;
  if (h.days.includes(now.day) && now.min >= o && now.min < c) {
    if (b && now.min >= hm(b[0]) && now.min < hm(b[1])) return { open_now: false, state: "break", text: L_.sBreakTill(b[1]) };
    if (c - now.min <= 30) return { open_now: true, state: "open", text: L_.sClosesIn(c - now.min) };
    return { open_now: true, state: "open", text: `${L_.sOpenTill(h.close)}${b ? ` (${L_.hBreak} ${b[0]}–${b[1]})` : ""}` };
  }
  for (let i = 0; i < 8; i++) {
    const d = ((now.day - 1 + i) % 7) + 1;
    if (h.days.includes(d) && (i > 0 || now.min < o)) return { open_now: false, state: "closed", text: L_.sClosedOpens(i === 0 ? L_.today : i === 1 ? L_.tomorrow : L_.onDay(L_.days[d - 1]), h.open) };
  }
  return { open_now: false, state: "closed", text: L_.sClosed };
}
// Статус на шалтер според работното време (примерни податоци).
function ctrStatus(c, lang = "mk") {
  const s = hoursStatus(c.hours, skopjeNow(), lang);
  return { cls: s.open_now ? "ok" : "no", text: s.text, open: !!s.open_now, s };
}

// ---------- безбедност ----------
const SOS = new RegExp([
  "болк\\p{L}* во град", "градите ме", "ме стега во град", "тешко диш", "не можам да диш", "се гушам", "гуши",
  "силно крвав", "крвавењ", "крвари", "губ\\p{L}* свест", "изгуби\\p{L}* свест", "онесвест", "несвест", "не реагира",
  "самоповред", "самоубиств", "да се убијам", "да се самоубијам", "не сакам да живеам",
  "мозочен удар", "инфаркт", "срцев удар", "конвулзи", "напад на епилепс", "отров",
  "dhimbje (në )?gjoks", "nuk marr frymë", "s'?marr frymë", "gjakderdhje", "humb\\p{L}* vetëdij", "pa vetëdije",
  "vetëvras", "të vras veten", "infarkt", "goditje në tru",
  "chest pain", "can'?t breathe", "cannot breathe", "short of breath", "heavy bleeding", "bleeding heavily",
  "unconscious", "passed out", "fainted", "suicid", "kill myself", "self[- ]harm", "hurt myself",
  "stroke", "heart attack", "seizure", "overdose", "poison",
].join("|"), "iu");
const isEmergency = (text) => SOS.test(text || "");
function guessLanguage(text, preferred = "mk") {
  if (/[а-шѓѕјљњќџ]/i.test(text || "")) return "mk";
  if (/[ëç]|\b(dhe|nuk|është|më|për|ku)\b/i.test(text || "")) return "sq";
  if (/[a-z]/i.test(text || "")) return "en";
  return preferred;
}
const EMERGENCY_TEXT = {
  mk: { summary: "Ова звучи итно. Веднаш јавете се на 194 (Итна медицинска помош) или 112.", step: "Итна помош — одете директно, без шалтери и редови", route: "Ако ви е лошо, не возете сами. Повикајте 194 или замолете некој да ве донесе.", warnings: ["Не чекајте во редови и не одете на шалтери.", "Ако некој е во опасност по живот, останете со него додека не пристигне помош.", "EveryStep не дава медицински совети. Слушајте ги упатствата од диспечерот на 194/112."], plan_b: "Ако не можете да стигнете, јавете се на 194 или 112 и чекајте ја брзата помош." },
  sq: { summary: "Kjo duket urgjente. Telefononi menjëherë 194 (Ndihma e shpejtë mjekësore) ose 112.", step: "Ndihma e shpejtë — shkoni drejtpërdrejt, pa sportele dhe radhë", route: "Nëse ndiheni keq, mos voziteni vetë. Telefononi 194 ose kërkoni dikë t'ju sjellë.", warnings: ["Mos prisni në radhë dhe mos shkoni te sportelet.", "Nëse dikush është në rrezik për jetën, qëndroni me të derisa të vijë ndihma.", "EveryStep nuk jep këshilla mjekësore. Ndiqni udhëzimet e dispeçerit në 194/112."], plan_b: "Nëse nuk mund të arrini, telefononi 194 ose 112 dhe prisni ambulancën." },
  en: { summary: "This sounds urgent. Call 194 (emergency medical service) or 112 right now.", step: "Emergency department — go straight there, no counters or queues", route: "If you feel unwell, do not drive yourself. Call 194 or ask someone to bring you.", warnings: ["Do not wait in queues or go to service counters.", "If someone's life is in danger, stay with them until help arrives.", "EveryStep does not give medical advice. Follow the instructions of the 194/112 dispatcher."], plan_b: "If you cannot get there, call 194 or 112 and wait for the ambulance." },
};

// ---------- помошни ----------
const uniq = (a) => [...new Set(a)];
function haversineKm(a, b) {
  const rad = (x) => (x * Math.PI) / 180, [lat1, lon1, lat2, lon2] = [a[0], a[1], b[0], b[1]].map(rad);
  const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
function travel(inst, loc) {
  if (!loc) return ["bus", null, null];
  const km = haversineKm([loc.lat, loc.lng], inst.coords);
  if (km < 1.5) return ["walk", Math.round((km / 4.5) * 60) + 2, km];
  if (km < 20) return ["bus", Math.round(((km * 1.3) / 18) * 60) + 10, km];
  return ["car", Math.round(((km * 1.25) / 60) * 60) + 10, km];
}
const emptyPlan = (extra) => ({
  emergency: false, institution_id: null, summary: "", clarifying_questions: [], pre_visit_checklist: [],
  total_estimate: { minutes: null, confidence: "low" }, route_to_institution: null, steps: [], warnings: [], last_updated: null, ...extra,
});
const accessText = (inst, mode) => (inst.access || []).find((a) => a.mode === mode)?.text || "";
function nearestEmergency(loc) {
  const withEr = Object.values(INSTS).filter((i) => i.emergency);
  if (!withEr.length) return null;
  if (!loc) return withEr[0];
  return withEr.reduce((a, b) => (haversineKm([loc.lat, loc.lng], b.coords) < haversineKm([loc.lat, loc.lng], a.coords) ? b : a));
}
const fl = (l) => (l === 0 ? t().ground : l < 0 ? t().basement : `${t().floor} ${l}`);
const flMk = (l) => (l === 0 ? "приземје" : l < 0 ? "подрум" : `${l}. кат`);

// =====================================================================
// КАМПУС (Клинички центар): услуги, рути и план
// =====================================================================
const SPEC = { "кардиолог": "K1", "срце": "K1", "ендокрин": "N3", "тироид": "N3", "дијабет": "N3", "хирург": "H1", "ортопед": "S1", "коска": "S1", "колено": "S1",
  "невролог": "N1", "гастро": "G1", "стомак": "G1", "пулмо": "Q1", "бели дробови": "Q1", "астма": "Q1", "уво": "E1", "грло": "E1", "орл": "E1",
  "дерматолог": "D1", "кожа": "D1", "очи": "O1", "очен": "O1", "офталм": "O1", "детск": "P2", "дете": "P2", "педијат": "P2", "гинеколог": "Y3", "бремен": "Y3",
  "уролог": "V3", "нефролог": "F2", "бубрег": "F2", "хематолог": "B1", "ревматолог": "Q2", "зглоб": "Q2", "онколог": "C1", "трауматолог": "T1",
  "интернист": "I1", "интерн": "I1", "стоматолог": "S2", "пластичн": "W1", "максилофац": "S3",
  "cardiolog": "K1", "heart": "K1", "endocrin": "N3", "diabet": "N3", "surgeon": "H1", "orthop": "S1", "neurolog": "N1", "gastro": "G1", "lung": "Q1", "pulmo": "Q1",
   "dermat": "D1", "skin": "D1", "eye": "O1", "child": "P2", "pediatr": "P2", "gyn": "Y3", "urolog": "V3", "nephro": "F2", "kidney": "F2", "hemato": "B1",
  "rheumat": "Q2", "oncolog": "C1", "internist": "I1", "dentist": "S2",
  "kardiolog": "K1", "zemr": "K1", "endokrin": "N3", "kirurg": "H1", "ortoped": "S1", "neurolog ": "N1", "mushkëri": "Q1", "dermatolog": "D1", "fëmij": "P2", "gjinekolog": "Y3", "urolog ": "V3" };
const SPEC_KW = Object.keys(SPEC);
const KC_SERVICES = [
  { name: "Специјалистички преглед со е-упат", kw: ["упат", "преглед", "специјалист", ...SPEC_KW.filter((k) => /[а-ш]/.test(k)), "referral", "specialist", "appointment", "udhëzim", "vizitë", "cardiolog", "kardiolog", "orthop", "ortoped", "neurolog"], steps: [
    { task: "Прием со е-упат", by: SPEC, ask: "Кај кој специјалист имате упат? На пр. кардиолог, ортопед, невролог.", ctr: "I1", docs: ["Лична карта", "Е-упат од матичен лекар"], cost: "0 ден.", min: 15, planb: "Ако шалтерот е затворен, прашајте на Инфо-пулт во зграда 11." },
    { task: "Преглед кај специјалист", ctr: "@prev", docs: ["Претходни наоди, ако имате"], cost: null, pay: "На шалтерот или на Каса во зграда 11", min: 30, planb: "Термин за контрола закажете на шалтерот за закажани прегледи или преку Мој термин (mojtermin.mk)." }] },
  { name: "Лабораториски анализи (вадење крв)", kw: ["вадење крв", "извад", "крв", "лаборатор", "анализ", "крвна слика", "blood test", "blood", "lab", "gjak", "analiz"], steps: [
    { task: "Пријава за анализи", ctr: "L1", docs: ["Лична карта", "Е-упат за лабораторија"], cost: null, pay: "Партиципација по анализа, на шалтерот", min: 15, planb: "Шалтерот прима само од 07:00 до 10:00. Ако задоцните, дојдете следниот работен ден.", notes: "Прашајте го вашиот лекар дали треба да дојдете на гладно." },
    { task: "Вадење крв", ctr: "@prev", docs: [], cost: "0 ден.", min: 15 },
    { task: "Подигање резултати (подоцна)", ctr: "L2", phase: 3, docs: ["Лична карта"], cost: "0 ден.", min: 10, proc: "Рокот проверете го на шалтерот." }] },
  { name: "Давање крв", kw: ["дадам крв", "давам крв", "давање крв", "дарувам крв", "дарител", "донир", "donate blood", "donate", "dhuroj gjak", "dhurim gjaku"], steps: [
    { task: "Пријава за дарители", ctr: "V1", docs: ["Лична карта"], cost: "0 ден.", min: 40, planb: "Ако имате настинка или пиете антибиотик, прашајте пред да дојдете.", notes: "Пред давање крв појадувајте лесно и пијте вода." }] },
  { name: "Рендген снимање", kw: ["рендген", "ртг", "снимам", "снимање", "снимка", "x-ray", "xray", "rentgen", "radiograf"], steps: [
    { task: "Рендген снимање", ctr: "R1", docs: ["Лична карта", "Е-упат за рендген"], cost: null, pay: "Каса во зграда 11 или на шалтерот", min: 25, proc: "Наодот го добивате истиот ден или подоцна, проверете на шалтерот.", planb: "Ако има голем ред, прашајте дали може термин за друг ден." }] },
  { name: "Компјутерска томографија (КТ)", kw: ["скенер", "томограф", "компјутерска", "ct scan", "skaner"], steps: [
    { task: "КТ снимање со упат", ctr: "R2", docs: ["Лична карта", "Е-упат за КТ", "Претходни наоди"], cost: "партиципација 560 ден.", min: 40, planb: "Без закажан термин, прво прашајте на шалтерот." }] },
  { name: "Медицинска документација и отпусна листа", kw: ["документац", "отпусна", "копија", "историја на болест", "извештај", "наод", "medical record", "discharge", "dokumentacion", "fletëdalje"], steps: [
    { task: "Барање за копија од документација", ctr: "A4", docs: ["Лична карта", "За друго лице: полномошно"], cost: "200 ден. по копија", min: 15, proc: "Рокот за издавање проверете го на шалтерот.", planb: "Ако шалтерот е затворен, прашајте на Инфо-пулт во приземје." }] },
  { name: "Специјалистички извештај за боледување", kw: ["боледување", "дознака", "отсуство", "потврда за работа", "sick leave", "sick note", "pushim mjekësor", "raport mjekësor"], explain: "Дознаката за боледување ја издава вашиот матичен лекар. Болницата ја заверува потврдата што ја носите кај матичниот лекар.", steps: [
    { task: "Заверка на потврда за боледување", ctr: "A5", docs: ["Лична карта", "Отпусна листа или наод од прегледот"], cost: "0 ден.", min: 15, planb: "Ако потврдата не е готова, побарајте да ја испратат до матичниот лекар." },
    { task: "Кај матичниот лекар: барање дознака", outside: "Вашиот матичен лекар (надвор од болницата)", docs: ["Лична карта", "Заверена потврда"], cost: "0 ден.", min: 20, planb: "Закажете термин кај матичниот лекар преку Мој термин (mojtermin.mk)." }] },
  { name: "Закажување контролен преглед", kw: ["контрола", "закаж", "термин", "follow-up", "schedule", "kontroll", "termin"], steps: [
    { task: "Закажување контрола", by: { "кардиолог": "K2", "срце": "K2", "гинеколог": "Y3", "бремен": "Y3", "дете": "P2", "детск": "P2", "ехо": "K4", "холтер": "K4", "ендоскоп": "G2", "емг": "N2", "еег": "N2", "алерг": "Q3", "cardiolog": "K2", "kardiolog": "K2", "child": "P2", "fëmij": "P2" }, ask: "Кај кој лекар треба да закажете контрола?", ctr: "A1", docs: ["Лична карта", "Наод со препорака за контрола"], cost: "0 ден.", min: 10, planb: "Термин може да се закаже и преку Мој термин (mojtermin.mk) со нов е-упат." }] },
  { name: "Ехо на срце и холтер", kw: ["ехо", "холтер", "echo", "holter"], steps: [{ task: "Ехо или холтер со упат", ctr: "K4", docs: ["Лична карта", "Е-упат"], cost: "партиципација 420 ден.", min: 30, planb: "Термин се закажува на истиот шалтер." }] },
  { name: "Ендоскопија", kw: ["ендоскоп", "гастроскоп", "колоноскоп", "endoscop"], steps: [{ task: "Закажување ендоскопија", ctr: "G2", docs: ["Лична карта", "Е-упат"], cost: "партиципација 380 ден.", min: 15, notes: "За ендоскопија обично се доаѓа на гладно. Прашајте на шалтерот." }] },
  { name: "Аптека", kw: ["аптека", "аптеката", "лекови", "рецепт", "pharmacy", "medicine", "barnator", "ilaç"], steps: [{ task: "Подигање лекови", ctr: "X1", docs: ["Лична карта", "Рецепт"], cost: null, min: 10 }] },
  { name: "Паркинг", kw: ["паркир", "паркинг", "parking", "park", "parkoj"], steps: [{ task: "Паркинг и наплата", ctr: "Z1", docs: [], cost: "50 ден./час", min: 5, planb: "Ако паркингот е полн, обидете се на паркингот P1 во средината на кампусот." }] },
  { name: "Информации", kw: ["информаци", "инфо", "прашам", "information", "help desk", "informacion"], steps: [{ task: "Прашајте на Инфо-пулт", ctr: "A1", docs: [], cost: "0 ден.", min: 5 }] },
  { name: "Плаќање партиципација", kw: ["каса", "уплат", "партиципац", "платам", "pay", "paguaj"], steps: [{ task: "Уплата на партиципација", ctr: "A3", docs: ["Лична карта", "Упат или сметка од шалтерот"], cost: null, min: 10 }] },
  { name: "Повреда и гипс", kw: ["скршен", "фрактур", "исчаш", "повреда", "гипс", "fracture", "broken", "thyer", "gips"], steps: [
    { task: "Прием трауматологија", ctr: "T1", docs: ["Лична карта", "Здравствена картичка"], cost: null, min: 30 },
    { task: "Гипсаона", ctr: "T3", docs: [], cost: null, min: 30 }] },
  { name: "Дијализа", kw: ["дијализ", "dialysis", "dializ"], steps: [{ task: "Дијализа", ctr: "F1", docs: ["Лична карта"], cost: "0 ден.", min: 10 }] },
  { name: "Алерго тестови и спирометрија", kw: ["алерг", "спирометр", "allerg", "alergji"], steps: [{ task: "Алерго тестови", ctr: "Q3", docs: ["Лична карта", "Е-упат"], cost: "партиципација 250 ден.", min: 30 }] },
  { name: "Аудиометрија", kw: ["аудиометр", "слух", "hearing", "dëgjim"], steps: [{ task: "Аудиометрија", ctr: "E2", docs: ["Лична карта", "Е-упат"], cost: null, min: 30 }] },
  { name: "ЕМГ и ЕЕГ", kw: ["емг", "еег", "emg", "eeg"], steps: [{ task: "Закажување ЕМГ/ЕЕГ", ctr: "N2", docs: ["Лична карта", "Е-упат"], cost: "партиципација 300 ден.", min: 15 }] },
  { name: "Сцинтиграфија", kw: ["сцинтиграф", "нуклеарн", "scintigra"], steps: [{ task: "Сцинтиграфија", ctr: "M1", docs: ["Лична карта", "Е-упат"], cost: "партиципација 600 ден.", min: 45 }] },
  { name: "Хемотерапија (дневна болница)", kw: ["хемотерап", "дневна болница", "chemo", "kimioterapi"], steps: [{ task: "Пријава во дневна болница", ctr: "C3", docs: ["Лична карта", "Терапевтски лист"], cost: "0 ден.", min: 15 }] },
  { name: "Зрачење (радиотерапија)", kw: ["зрачење", "радиотерап", "radiotherap", "rrezatim"], steps: [{ task: "Распоред за зрачење", ctr: "C2", docs: ["Лична карта"], cost: "0 ден.", min: 15 }] },
  { name: "Посета во породилиште", kw: ["породил", "бебе", "maternity", "lindj"], steps: [{ task: "Инфо за посетители", ctr: "Y4", docs: [], cost: "0 ден.", min: 5, planb: "Посетите се од 14:00 до 16:00." }] },
];

const legStart = (gateId) => ({ node: gateId, p: NODE[gateId].p });
function cpath(from, to) {
  const dist = { [from]: 0 }, prev = {}, q = new Set(Object.keys(NODE));
  while (q.size) {
    let u = null;
    for (const n of q) if (dist[n] !== undefined && (u === null || dist[n] < dist[u])) u = n;
    if (u === null) break;
    q.delete(u);
    if (u === to) break;
    for (const [v, d] of ADJ[u] || []) if (dist[u] + d < (dist[v] ?? Infinity)) { dist[v] = dist[u] + d; prev[v] = u; }
  }
  if (dist[to] === undefined) return null;
  const out = [to];
  while (out[0] !== from) out.unshift(prev[out[0]]);
  return out;
}
const plen = (P) => P.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0);
// Отсечка од почетна точка (влез на кампус или претходна зграда) до влезот на зградата
function leg(from, bid) {
  const b = CB[bid], ids = cpath(from.node, b.node);
  if (!ids) return null;
  const P = [from.p, ...ids.map((i) => NODE[i].p), b.ent];
  const m = Math.round((plen(P) * MPP) / 10) * 10;
  return { P, m, min: Math.max(1, Math.round(m / 70)) };
}
function chooseGate(firstB, loc) {
  if (S.gate && NODE[S.gate]) return S.gate;
  if (loc) return GATES.filter((g) => g.lat).reduce((a, b) => (haversineKm([loc.lat, loc.lng], [b.lat, b.lng]) < haversineKm([loc.lat, loc.lng], [a.lat, a.lng]) ? b : a)).id;
  if (!firstB) return "G1";
  return GATES.reduce((a, g) => { const l = leg(legStart(g.id), firstB); return l && (!a.l || l.m < a.l.m) ? { id: g.id, l } : a; }, { id: "G1", l: null }).id;
}
const norm = (s) => s.toLowerCase().replace(/ѓ/g, "г").replace(/ќ/g, "к").replace(/[„“"]/g, "");
const IDX = [];
const all3 = (x) => [x, tx(x, "en"), tx(x, "sq")].join(" ");
BUILDINGS.forEach((b) => {
  if (b.floors.length) IDX.push({ text: `${all3(b.name)} ${all3(b.short)}`, label: `${b.short} (зграда ${b.number})`, sub: b.name, b: b.id, level: b.floors[0].level, ui: 0, ctr: b.floors[0].units[0]?.ctrs[0]?.id || null });
  b.floors.forEach((f) => f.units.forEach((u, ui) => {
    IDX.push({ text: `${all3(u.name)} ${all3(b.short)}`, label: u.name, sub: `${b.short} · ${flMk(f.level)} · соба ${u.room}`, b: b.id, level: f.level, ui, ctr: u.ctrs[0]?.id || null });
    u.ctrs.forEach((c) => IDX.push({ text: `${all3(c.name)} ${all3(u.name)}`, label: `${c.name}, ${u.name}`, sub: `${b.short} · ${flMk(f.level)}`, b: b.id, level: f.level, ui, ctr: c.id }));
  }));
});
function searchCampus(q, n = 1) {
  const words = norm(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4).map((w) => w.slice(0, Math.max(4, w.length - 2)));
  if (!words.length) return n === 1 ? null : [];
  const scored = IDX.map((x) => { const nx = norm(x.text); return [words.reduce((a, w) => a + (nx.includes(w) ? w.length : 0), 0), x]; }).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
  return n === 1 ? scored[0]?.[1] || null : scored.slice(0, n).map((x) => x[1]);
}
const locOfCtr = (id) => { const x = CTR[id]; return x ? { b: x.b.id, level: x.f.level, ui: x.ui, ctr: id } : null; };

function campusStepOut(st, n, loc, legInfo, demo) {
  const b = CB[loc.b], f = b.floors.find((x) => x.level === loc.level), u = f?.units[loc.ui], c = loc.ctr ? CTR[loc.ctr]?.c : null;
  const cs = c ? ctrStatus(c) : null;
  return {
    order: n, task: st.task, room: `Зграда ${b.number} · ${b.short} · ${flMk(loc.level)}${u ? ` · соба ${u.room}` : ""}`, roomMk: `зграда ${b.number}, ${b.short}, ${flMk(loc.level)}${u ? `, соба ${u.room}` : ""}`,
    counter: c ? c.name : (u ? u.name : ""), floor: loc.level, loc, open_now: cs ? cs.open : null, status: cs ? cs.text : "", statusCls: cs ? cs.cls : "",
    documents_needed: st.docs || [], cost: st.cost ?? null, where_to_pay: st.pay || null, processing_time: st.proc || null, plan_b: st.planb || "",
    step_estimate_minutes: st.min || null, needs_verification: demo,
    walk: legInfo && !legInfo.same ? T.mk.walkF(legInfo.min, legInfo.m) : "", walkMin: legInfo && !legInfo.same ? legInfo.min : null, walkM: legInfo && !legInfo.same ? legInfo.m : null, phase: st.phase || 0,
  };
}

function planCampus(message, inst, loc, prefs) {
  const text = message.toLowerCase(), demo = inst.data_status === "demo";
  const scored = KC_SERVICES.map((s) => [s.kw.reduce((a, k) => a + (text.includes(k) ? k.length : 0), 0), s]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
  const best = scored[0]?.[0] || 0;
  const matched = scored.filter((x) => x[0] >= best * 0.4).slice(0, 3).map((x) => x[1]);
  const raw = [], questions = [], explain = [], outside = [];
  for (const svc of matched) {
    if (svc.explain) explain.push(svc.explain);
    let prev = null;
    for (const st of svc.steps) {
      if (st.outside) { outside.push(st); continue; }
      let id = null;
      if (st.ctr === "@prev") id = prev;
      else {
        if (st.by) for (const k of Object.keys(st.by)) if (text.includes(k)) { id = st.by[k]; break; }
        if (!id && st.by && st.ask) questions.push(st.ask);
        id = id || st.ctr;
      }
      prev = id;
      const dup = st.ctr !== "@prev" && raw.find((r) => r.id === id && r.svc !== svc && !r.prevRef);
      if (dup) { if (!dup.task.includes(st.task)) dup.task += ` + ${st.task.toLowerCase()}`; dup.docs = uniq([...dup.docs, ...(st.docs || [])]); continue; }
      raw.push({ ...st, id, svc, docs: [...(st.docs || [])], prevRef: st.ctr === "@prev" });
    }
  }
  if (!matched.length) {
    const hit = searchCampus(message);
    if (!hit) {
      const names = KC_SERVICES.slice(0, 6).map((s) => s.name.toLowerCase());
      return emptyPlan({ institution_id: inst.id, summary: "Ми треба малку повеќе информации за да ве насочам.", clarifying_questions: [`Што точно треба да завршите? На пример: ${names.join(", ")}.`], last_updated: inst.last_updated });
    }
    return planToCampus(inst, { b: hit.b, level: hit.level, ui: hit.ui, ctr: hit.ctr }, loc, `Оди до: ${hit.label}`);
  }
  raw.sort((a, b) => (a.phase || 0) - (b.phase || 0));
  const now = raw.filter((r) => (r.phase || 0) < 3), first = now[0] ? locOfCtr(now[0].id) : null;
  const gate = chooseGate(first?.b, loc);
  let from = legStart(gate), curB = null, walkMin = 0;
  const route = { gate, P: [], stops: [] }, steps = [], warnings = [], checklist = [];
  raw.forEach((st, i) => {
    const l = locOfCtr(st.id);
    if (!l) return;
    let li = null;
    if ((st.phase || 0) < 3) {
      if (l.b !== curB) {
        const lg = leg(from, l.b);
        if (lg) { li = lg; route.P.push(...(route.P.length ? lg.P.slice(1) : lg.P)); walkMin += lg.min; }
        from = { node: CB[l.b].node, p: CB[l.b].ent }; curB = l.b;
      } else li = { same: true };
    }
    const out = campusStepOut(st, steps.length + 1, l, li, demo);
    if ((st.phase || 0) < 3) route.stops.push({ b: l.b, n: out.order });
    if (out.open_now === false && out.status) warnings.push(`${out.counter}: ${out.status}.`);
    if (st.notes) warnings.push(st.notes);
    checklist.push(...out.documents_needed);
    steps.push(out);
  });
  for (const st of outside) {
    checklist.push(...(st.docs || []));
    steps.push({ order: steps.length + 1, task: st.task, room: st.outside, roomMk: st.outside, counter: "", floor: null, loc: null, open_now: null, status: "", documents_needed: st.docs || [], cost: st.cost ?? null, where_to_pay: null, processing_time: null, plan_b: st.planb || "", step_estimate_minutes: st.min, needs_verification: true, walk: "" });
  }
  const [mode, travelMin, km] = travel(inst, loc);
  const total = (travelMin || 0) + walkMin + steps.filter((s) => (s.phase || 0) < 3 && s.loc).reduce((a, s) => a + (s.step_estimate_minutes || 0), 0);
  if (steps.some((s) => s.cost === null)) { warnings.push("Цената за некои чекори ја нема во податоците. Проверете ја на шалтерот."); checklist.push("Готовина или платежна картичка"); }
  if (demo) warnings.push(inst.data_note);
  const names = matched.map((s) => s.name.toLowerCase()).join(" и ");
  return emptyPlan({
    institution_id: inst.id, summary: [`Ќе завршите: ${names} во ${inst.name.mk}.`, ...explain].join(" "),
    clarifying_questions: uniq(questions).slice(0, 2), pre_visit_checklist: uniq(checklist),
    total_estimate: { minutes: total || null, confidence: "low" },
    route_to_institution: { mode, entrance: NODE[gate].gate, gate, km, instructions: [km !== null ? `Растојание по права линија: околу ${km.toFixed(1)} км.` : "", accessText(inst, mode)].filter(Boolean).join(" ") },
    steps, warnings: uniq(warnings), last_updated: inst.last_updated, croute: route,
  });
}
// Насоки до едно место. Без task: „Насоки до тука: <место>“ на јазикот на корисникот (се пресметува при прикажување).
function planToCampus(inst, loc, lg, task) {
  const gate = chooseGate(loc.b, lg), l = leg(legStart(gate), loc.b), demo = inst.data_status === "demo";
  const out = campusStepOut({ task: task || `${T.mk.dirHere}: ${placeLabel(loc, "mk")}`, docs: [], cost: null, min: 5 }, 1, loc, l, demo);
  if (!task) out.go = true;
  const [mode, travelMin, km] = travel(inst, lg);
  return emptyPlan({
    institution_id: inst.id, summary: `${out.counter || CB[loc.b].short}: ${out.roomMk}.`, steps: [out],
    total_estimate: { minutes: (travelMin || 0) + (l?.min || 0) || null, confidence: "low" },
    route_to_institution: { mode, entrance: NODE[gate].gate, gate, km, instructions: accessText(inst, mode) },
    warnings: out.open_now === false && out.status ? [`${out.counter}: ${out.status}.`, inst.data_note] : [inst.data_note], last_updated: inst.last_updated,
    croute: { gate, P: l ? l.P : [], stops: [{ b: loc.b, n: 1 }] }, goLoc: task ? null : loc,
  });
}
// Име на местото (шалтер, одделение или зграда) на даден јазик
function placeLabel(loc, lang) {
  const b = CB[loc.b], u = b.floors.find((x) => x.level === loc.level)?.units[loc.ui];
  return tx(u ? u.name : b.short, lang);
}
// „Зграда 7 · Интерни клиники · Приземје · соба 001“ на даден јазик
function locText(loc, lang) {
  const L_ = T[lang], b = CB[loc.b], u = b.floors.find((x) => x.level === loc.level)?.units[loc.ui];
  const f = loc.level === 0 ? L_.ground : loc.level < 0 ? L_.basement : `${L_.floor} ${loc.level}`;
  return `${L_.bld} ${b.number} · ${tx(b.short, lang)} · ${f}${u ? ` · ${L_.room.toLowerCase()} ${u.room}` : ""}`;
}
// Делови од чекор што зависат од местото, на даден јазик (имињата и статусот доаѓаат од податоците).
function stepPlace(s, lang) {
  if (!s.loc) return { counter: s.counter, room: s.room, status: s.status, cls: s.statusCls || "" };
  const c = s.loc.ctr ? CTR[s.loc.ctr]?.c : null, u = CB[s.loc.b].floors.find((x) => x.level === s.loc.level)?.units[s.loc.ui];
  const cs = c ? ctrStatus(c, lang) : null;
  return { counter: c ? tx(c.name, lang) : u ? tx(u.name, lang) : "", room: locText(s.loc, lang), status: cs ? (s.open_now === true && !cs.open ? s.status : cs.text) : s.status, cls: cs ? (s.open_now === true && !cs.open ? s.statusCls || "" : cs.cls) : s.statusCls || "" };
}
// Рутата на постоечки план, повторно пресметана од избраниот влез (S.gate).
function recroute(p) {
  if (!p?.croute || !S.gate || !NODE[S.gate]) return;
  let from = legStart(S.gate), cur = null;
  const P = [];
  p.steps.forEach((s) => {
    if (!s.loc || (s.phase || 0) >= 3) return;
    if (s.loc.b === cur) return;
    const lg = leg(from, s.loc.b);
    if (lg) { P.push(...(P.length ? lg.P.slice(1) : lg.P)); s.walk = T.mk.walkF(lg.min, lg.m); s.walkMin = lg.min; s.walkM = lg.m; }
    from = { node: CB[s.loc.b].node, p: CB[s.loc.b].ent }; cur = s.loc.b;
  });
  p.croute = { ...p.croute, gate: S.gate, P };
  if (p.route_to_institution) { p.route_to_institution.gate = S.gate; p.route_to_institution.entrance = NODE[S.gate].gate; }
}
function emergencyCampus(inst, lang, loc, text) {
  const tx = EMERGENCY_TEXT[lang] || EMERGENCY_TEXT.mk;
  const id = /дете|бебе|child|baby|fëmij/i.test(text) ? "P1" : /мозочен|stroke|goditje/i.test(text) ? "N4" : /отров|poison|helm|overdose/i.test(text) ? "X2" : /град|срц|chest|heart|gjoks|zemr|инфаркт|infarkt/i.test(text) ? "K3" : inst.emergency.counter;
  const l = locOfCtr(id), gate = chooseGate(l.b, loc), lg = leg(legStart(gate), l.b);
  const out = campusStepOut({ task: tx.step, docs: [], cost: null, planb: tx.plan_b }, 1, l, lg, inst.data_status === "demo");
  out.open_now = true;
  return emptyPlan({
    emergency: true, institution_id: inst.id, summary: tx.summary, warnings: [...tx.warnings], last_updated: inst.last_updated,
    route_to_institution: { mode: "car", entrance: NODE[gate].gate, gate, instructions: `${tx.route} ${inst.emergency.note || ""}`.trim() },
    total_estimate: { minutes: travel(inst, loc)[1], confidence: "low" }, steps: [out],
    croute: { gate, P: lg ? lg.P : [], stops: [{ b: l.b, n: 1 }] },
  });
}

// =====================================================================
// ЗГРАДА СО ХОДНИК (МВР): граф, рута и цртање (од претходната верзија)
// =====================================================================
const W = 1000, H = 560, TOP = 250, BOT = 310, CY = 280, LIFT_X = 165;
const doorOf = (r) => ({ x: r.x + r.w / 2, y: r.side === "top" ? TOP : BOT });
const doorX = (r) => r.x + r.w / 2;
function buildGraph(inst, stepFree) {
  const nodes = new Map(), adj = new Map();
  const add = (id, n) => { nodes.set(id, n); adj.set(id, []); };
  const link = (a, b, w, kind = "walk") => { adj.get(a).push({ to: b, w, kind }); adj.get(b).push({ to: a, w, kind }); };
  for (const f of inst.floors) {
    const xs = new Set(f.rooms.map((r) => doorOf(r).x));
    if (f.level === 0) inst.entrances.forEach((e) => xs.add(e.corridor_x));
    const sorted = [...xs].sort((a, b) => a - b);
    sorted.forEach((x) => add(`c${f.level}_${x}`, { floor: f.level, x, y: CY }));
    sorted.slice(1).forEach((x, i) => link(`c${f.level}_${sorted[i]}`, `c${f.level}_${x}`, x - sorted[i]));
    for (const r of f.rooms) { const d = doorOf(r); add(r.id, { floor: f.level, x: d.x, y: d.y, room: r }); link(r.id, `c${f.level}_${d.x}`, 30); }
  }
  for (const e of inst.entrances) {
    if (stepFree && !e.step_free) continue;
    add(e.id, { floor: 0, x: e.x, y: e.y, entrance: e });
    link(e.id, `c0_${e.corridor_x}`, Math.hypot(e.x - e.corridor_x, e.y - CY));
  }
  const groups = {};
  inst.floors.forEach((f) => f.rooms.filter((r) => r.vgroup).forEach((r) => { (groups[`${r.kind}:${r.vgroup}`] ||= []).push({ id: r.id, level: f.level }); }));
  for (const [key, list] of Object.entries(groups)) {
    const stairs = key.startsWith("stairs");
    if (stairs && stepFree) continue;
    list.sort((a, b) => a.level - b.level);
    list.slice(1).forEach((n, i) => link(list[i].id, n.id, stairs ? 120 : 160, stairs ? "stairs" : "elevator"));
  }
  return { nodes, adj };
}
function dijkstra(g, from, to) {
  const dist = new Map([[from, 0]]), prev = new Map(), done = new Set();
  while (true) {
    let u = null, best = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < best) { best = d; u = k; }
    if (u === null) return null;
    if (u === to) break;
    done.add(u);
    for (const e of g.adj.get(u) || []) { const nd = best + e.w; if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, { id: u, kind: e.kind }); } }
  }
  const path = [{ id: to, kind: "walk" }];
  for (let p = prev.get(to); p; p = prev.get(p.id)) path.unshift({ id: p.id, kind: p.kind });
  return path;
}
function routeThrough(inst, entranceId, stopIds, stepFree) {
  const g = buildGraph(inst, stepFree), ids = [entranceId, ...stopIds].filter((id) => g.nodes.has(id)), out = [];
  for (let i = 1; i < ids.length; i++) { const p = dijkstra(g, ids[i - 1], ids[i]); if (p) out.push(...(out.length ? p.slice(1) : p)); }
  return out.map((p) => ({ ...p, ...g.nodes.get(p.id) }));
}
function pickEntrance(inst, name, stepFree, firstStop) {
  const ok = inst.entrances.filter((e) => e.step_free || !stepFree);
  const byName = ok.find((e) => name && (e.name === name || name.includes(e.name) || e.name.includes(name)));
  if (byName) return byName;
  if (!firstStop) return ok[0];
  return ok.reduce((a, b) => (Math.abs(b.corridor_x - firstStop.x) < Math.abs(a.corridor_x - firstStop.x) ? b : a));
}
function wrap(text, maxChars) {
  const words = String(text).split(/\s+/), lines = [];
  let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}
function drawFloor(svg, inst, level, { route = [], stops = [], found = null, stepFree = false }) {
  const floor = inst.floors.find((f) => f.level === level), hit = new Map(stops.map((s) => [s.id, s.n]));
  let html = `<rect class="shell-rect" x="4" y="24" width="${W - 8}" height="${H - 48}" rx="14"/><rect class="corr" x="4" y="${TOP}" width="${W - 8}" height="${BOT - TOP}"/>`;
  for (const r of floor.rooms) {
    const y = r.side === "top" ? 30 : BOT, h = r.side === "top" ? TOP - 30 : H - 30 - BOT;
    const [head, ...rest] = r.name.split(" — "), big = r.w < 120 ? 15 : 16, small = 13.5;
    const lines = [...wrap(head, Math.max(3, Math.floor((r.w - 10) / (big * 0.56)))).map((s) => [s, big, 1]), ...(rest.length ? wrap(rest.join(" — "), Math.max(4, Math.floor((r.w - 10) / (small * 0.55)))).map((s) => [s, small, 0]) : [])];
    const cx = r.x + r.w / 2, ty = y + h / 2 - (lines.length - 1) * 9 + 5;
    html += `<g class="room k-${r.kind}${hit.has(r.id) ? " hit" : ""}${found === r.id ? " found" : ""}" data-id="${esc(r.id)}" tabindex="0" role="button" aria-label="${esc(r.name)}"><rect x="${r.x}" y="${y}" width="${r.w}" height="${h}" rx="6"/><text text-anchor="middle">${lines.map(([s, size, bold], i) => `<tspan x="${cx}" y="${ty + i * 18}" style="font-size:${size}px;font-weight:${bold ? 700 : 400}">${esc(s)}</tspan>`).join("")}</text></g>`;
  }
  if (level === 0) for (const e of inst.entrances) {
    let arrow, label;
    if (e.y >= H) { arrow = `M${e.x - 14} ${H + 10} L${e.x + 14} ${H + 10} L${e.x} ${H - 12}Z`; label = `<text x="${e.x}" y="${H + 32}" text-anchor="middle">${esc(e.name)}</text>`; }
    else { const west = e.x <= 0, ax = west ? -34 : W + 34, tip = west ? -6 : W + 6; arrow = `M${ax} ${e.y - 14} L${ax} ${e.y + 14} L${tip} ${e.y}Z`; label = `<text transform="translate(${west ? -18 : W + 26} ${e.y - 24}) rotate(-90)" text-anchor="start">${esc(e.name)}</text>`; }
    html += `<g class="ent${stepFree && !e.step_free ? " blocked" : ""}"><path d="${arrow}"/>${label}</g>`;
  }
  const segs = []; let cur = [];
  route.forEach((p, i) => { if (p.floor === level) cur.push(p); const next = route[i + 1]; if (cur.length && (!next || next.floor !== level)) { segs.push(cur); cur = []; } });
  for (const s of segs) { if (s.length < 2) continue; const d = s.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" "); html += `<path class="route" d="${d}"/><path class="route2" d="${d}"/>`; }
  route.forEach((p, i) => { const next = route[i + 1]; if (p.floor === level && next && next.floor !== level) html += `<g class="xfer"><title>${esc((next.kind === "stairs" ? t().stairs : t().lift) + " " + next.floor)}</title><circle cx="${p.x}" cy="${p.y + 28}" r="20"/><text x="${p.x}" y="${p.y + 33}" text-anchor="middle">${next.kind === "stairs" ? "⇅" : "▲▼"} ${next.floor}</text></g>`; });
  for (const s of stops) {
    const n = route.find((p) => p.id === s.id) || (() => { const r = floor.rooms.find((x) => x.id === s.id); return r ? { ...doorOf(r), floor: level } : null; })();
    if (!n || n.floor !== level) continue;
    html += `<g class="badge"><circle cx="${n.x}" cy="${n.y}" r="17"/><text x="${n.x}" y="${n.y + 6}" text-anchor="middle">${s.n}</text></g>`;
  }
  svg.innerHTML = html;
}
function roomIndex(inst) { const out = {}; inst.floors.forEach((f) => f.rooms.forEach((r) => { out[r.id] = [r, f.level]; })); return out; }
function chooseEntrance(inst, stepFree, first) {
  const opts = inst.entrances.filter((e) => e.step_free || !stepFree);
  if (!first) return opts[0];
  const [room, level] = first, target = level === 0 ? doorX(room) : LIFT_X;
  return opts.reduce((a, b) => (Math.abs(b.corridor_x - target) < Math.abs(a.corridor_x - target) ? b : a));
}
const score = (svc, text) => svc.keywords.reduce((s, k) => s + (text.includes(k.toLowerCase()) ? k.length : 0), 0);
function planBldg(message, inst, loc, prefs) {
  const text = message.toLowerCase(), now = skopjeNow();
  const matched = inst.services.map((s) => [score(s, text), s]).filter(([sc]) => sc > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, s]) => s);
  if (!matched.length) return emptyPlan({ institution_id: inst.id, summary: "Ми треба малку повеќе информации за да ве насочам.", clarifying_questions: [`Што точно треба да завршите? На пример: ${inst.services.map((s) => s.name.toLowerCase()).slice(0, 6).join(", ")}.`], last_updated: inst.last_updated });
  const index = roomIndex(inst), warnings = [], collected = new Map();
  for (const svc of matched) for (const st of svc.steps) {
    if (!st.rooms.length) continue;
    const open = st.rooms.filter((r) => hoursStatus(index[r][0].hours, now).open_now);
    const roomId = (open.length ? open : st.rooms)[0];
    if (collected.has(roomId)) { const c = collected.get(roomId); if (!c.task.includes(st.task)) c.task += ` + ${st.task.toLowerCase()}`; c.documents = uniq([...c.documents, ...st.documents]); continue; }
    collected.set(roomId, { ...st, roomId, documents: [...st.documents], svc });
  }
  const ordered = [...collected.values()].sort((a, b) => {
    const ka = [a.phase < 3 ? a.phase : 9, index[a.roomId][1], doorX(index[a.roomId][0])], kb = [b.phase < 3 ? b.phase : 9, index[b.roomId][1], doorX(index[b.roomId][0])];
    return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2];
  });
  const first = ordered.length ? index[ordered[0].roomId] : null, ent = chooseEntrance(inst, !!prefs.step_free, first);
  const [mode, travelMin, km] = travel(inst, loc);
  let steps = [], total = travelMin || 0, prevFloor = 0, checklist = [], pay = false;
  const demo = inst.data_status === "demo";
  for (const st of ordered) {
    const [room, level] = index[st.roomId], s = hoursStatus(room.hours, now);
    let planB = st.plan_b || "";
    if (s.state === "break" || s.state === "closed") warnings.push(`${room.name}: ${s.text}.`);
    if (inst.eservice && !planB.includes("uslugi.gov.mk")) planB += " Проверете дали услугата е достапна и на uslugi.gov.mk.";
    if (st.cost == null || st.where_to_pay) pay = true;
    if (st.phase < 3) { total += (st.minutes || 0) + Math.abs(level - prevFloor) * 3; prevFloor = level; }
    checklist.push(...st.documents);
    steps.push({ order: steps.length + 1, task: st.task, floor: level, room: `${room.name} · ${flMk(level)}`, roomMk: `${room.name}, ${flMk(level)}`, counter: room.name, map_node_id: room.id,
      documents_needed: st.documents, cost: st.cost ?? null, where_to_pay: st.where_to_pay ?? null, processing_time: st.processing_time ?? null, open_now: s.open_now, status: s.text, statusCls: s.open_now ? "ok" : "no",
      step_estimate_minutes: st.minutes ?? null, plan_b: planB.trim(), needs_verification: !!(st.cost == null || st.svc.needs_verification || demo), reports: [], walk: "" });
  }
  if (steps.some((s) => s.cost === null)) warnings.push("Цената за некои чекори ја нема во податоците. Проверете ја на шалтерот.");
  if (pay) checklist.push("Готовина или платежна картичка");
  if (!inst.crowd_data) warnings.push("Проценката на времето е груба: нема податоци за гужви.");
  if (demo) warnings.push(inst.data_note);
  return emptyPlan({
    institution_id: inst.id, summary: `Ќе завршите: ${matched.map((s) => s.name.toLowerCase()).join(" и ")} во ${inst.name.mk}.`,
    pre_visit_checklist: uniq(checklist), total_estimate: { minutes: total || null, confidence: "low" },
    route_to_institution: { mode, entrance: ent.name, km, instructions: [km !== null ? `Растојание по права линија: околу ${km.toFixed(1)} км.` : "", accessText(inst, mode), `Влезете на: ${ent.name}. ${ent.note || ""}`].filter(Boolean).join(" ").trim() },
    steps, warnings: uniq(warnings), last_updated: inst.last_updated,
  });
}
function planOffline(message, inst, loc, prefs) {
  const lang = S.lang;
  if (isEmergency(message)) {
    const er = inst?.emergency ? inst : nearestEmergency(loc);
    return { plan: emergencyCampus(er, lang, loc, message), source: "safety" };
  }
  const plan = inst.model === "campus" ? planCampus(message, inst, loc, prefs) : planBldg(message, inst, loc, prefs);
  if (lang !== "mk" && !AI.on) plan.warnings.unshift({ sq: "Përgjigjja është në maqedonisht, sepse të dhënat janë në maqedonisht.", en: "This answer is in Macedonian because the data is in Macedonian." }[lang]);
  return { plan, source: "local" };
}

// =====================================================================
// АПЛИКАЦИЈА
// =====================================================================
const prefs0 = store.get("prefs", {});
const S = {
  lang: store.get("lang", "mk"),
  prefs: { step_free: !!prefs0.step_free, large_text: !!(prefs0.large_text || prefs0.senior), voice_out: prefs0.voice_out ?? true, hands_free: prefs0.hands_free ?? false, rate: prefs0.rate ?? 1, voice: prefs0.voice ?? "auto" },
  place: null, inst: null, me: null, plan: null, source: null, route: [], stops: [], floor: 0, found: null,
  tab: "home", stage: null, gate: store.get("gate", null), inB: "B07", inLevel: 0, inUnit: null, inCtr: null, cview: { x: 0, y: 0, w: CW, h: CH }, cfit: false, sel: null, country: false,
  live: { on: false, follow: true, last: null, outWarned: false },
};
if (S.gate && !NODE[S.gate]) S.gate = null;
const t = () => T[S.lang];
const nameOf = (p) => p.name[S.lang] || p.name.mk;
const ICON = { hospital: "Б", health_center: "З", administration: "И", mall: "Т" };
// Места со план „наскоро“ (на пр. МВР): се гледаат на мапата, но уште немаат насоки.
const SOON = new Set(PD.soon || []);
const summarize = (i) => ({ id: i.id, type: i.type, name: i.name, city: i.city, address: i.address, coords: i.coords, indoor: !SOON.has(i.id) });
const PLACES = [...Object.values(INSTS).map(summarize), ...PD.pins.map((p) => ({ ...p, indoor: false }))];

function toast(msg, ms = 4200) {
  const el = $("#toast");
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), ms);
}

// ---------- мапа на Македонија ----------
const map = L.map("map", { zoomControl: false }).setView([41.6, 21.7], 8);
L.control.zoom({ position: "bottomleft" }).addTo(map);
const isDark = () => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
const TILE_URL = CFG.tileUrl || "";
const CITIES = [["Скопје", 41.9981, 21.4254], ["Битола", 41.0314, 21.3347], ["Тетово", 42.0106, 20.9714], ["Охрид", 41.1231, 20.8016], ["Штип", 41.7458, 22.1958], ["Куманово", 42.1322, 21.7144], ["Прилеп", 41.3451, 21.555], ["Велес", 41.7156, 21.7756], ["Струмица", 41.4378, 22.6427], ["Гостивар", 41.7972, 20.9083], ["Кавадарци", 41.4331, 22.0119], ["Кочани", 41.9164, 22.4128], ["Гевгелија", 41.1392, 22.5025], ["Струга", 41.1778, 20.6783], ["Кичево", 41.5129, 20.9589], ["Дебар", 41.525, 20.5272], ["Крива Паланка", 42.2017, 22.3317], ["Делчево", 41.9672, 22.7747]];
const addCities = () => CITIES.forEach(([n, lat, lng]) => L.marker([lat, lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: "", iconSize: [0, 0], html: `<span class="city">${esc(n)}</span>` }) }).addTo(map));
let streetTiles = null;
if (TILE_URL) {
  const tiles = L.tileLayer(TILE_URL, { maxZoom: 19, className: "tiles", attribution: CFG.tileAttribution || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  streetTiles = tiles;
  let ok = 0, bad = 0;
  tiles.on("tileload", () => ok++);
  tiles.on("tileerror", () => { if (++bad >= 4 && !ok && $("#mapNote").hidden) { $("#mapNote").textContent = t().tilesFail; $("#mapNote").hidden = false; map.removeLayer(tiles); addCities(); } });
} else addCities();

const markers = new Map();
let meMarker = null;
const pinIcon = (p, sel) => L.divIcon({ className: "", iconSize: [36, 36], iconAnchor: [4, 36], html: `<div class="pin${p.indoor ? "" : " soon"}${sel ? " sel" : ""}"><i>${ICON[p.type] || "•"}</i></div>` });
function drawMarkers() {
  markers.forEach((m) => m.remove()); markers.clear();
  for (const p of PLACES) {
    const m = L.marker(p.coords, { icon: pinIcon(p, S.place?.id === p.id), title: nameOf(p), keyboard: true }).addTo(map);
    m.on("click", () => showPinCard(p.id));
    markers.set(p.id, m);
  }
}
function showPinCard(id) {
  const p = PLACES.find((x) => x.id === id), L_ = t();
  $("#pinCard").hidden = false;
  $("#pinCard").innerHTML = `<h2>${esc(nameOf(p))}</h2><p>${esc(p.address || p.city || "")} · ${p.indoor ? L_.indoor : L_.soon}</p>
    <div class="acts">${p.id === S.place?.id ? `<button class="btn red" data-act="open">${ico(S.inst?.model === "campus" ? "map" : "bld")}${L_.seeIn}</button>` : `<button class="btn red" data-act="pick" data-id="${esc(p.id)}">${ico("pin")}${L_.pick}</button>`}<button class="btn" data-act="ask">${ico("search")}${L_.ask}</button></div>`;
}
$("#pinCard").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  if (b.dataset.act === "pick") { selectPlace(b.dataset.id); showPinCard(b.dataset.id); }
  else if (b.dataset.act === "open") { if (S.inst?.model === "campus") { S.country = false; showStage("campus"); } else setTab("inside"); }
  else if (b.dataset.act === "ask") { setTab("home"); $("#msg").focus(); }
});
function setMe(lat, lng, quiet) {
  S.me = { lat, lng };
  if (!quiet) meMoved(true);
  if (meMarker) meMarker.setLatLng([lat, lng]);
  else meMarker = L.marker([lat, lng], { icon: L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }), title: t().you, zIndexOffset: 1000 }).addTo(map);
  store.set("me", S.me);
}
map.on("click", (e) => { if (S.live.on) return; setMe(e.latlng.lat, e.latlng.lng); toast(t().locSet); });
$("#locBtn").addEventListener("click", () => {
  if (!navigator.geolocation) { toast(t().locFail); return; }
  navigator.geolocation.getCurrentPosition((pos) => { setMe(pos.coords.latitude, pos.coords.longitude); guideTo(S.me); overview(S.me); toast(t().locSet); }, () => toast(t().locFail), { enableHighAccuracy: true, timeout: 10000 });
});

// ---------- кампус (SVG) ----------
const NS = "http://www.w3.org/2000/svg", csvg = $("#cmap");
const sel = (tag, a, p) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const pts = (p) => p.map((q) => q.join(",")).join(" ");
const cen = (p) => { let a = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length], f = x1 * y2 - x2 * y1; a += f; x += (x1 + x2) * f; y += (y1 + y2) * f; } a /= 2; return a ? [x / (6 * a), y / (6 * a)] : p[0]; };
function hull(P) { P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of P.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
function drawCampusBase() {
  const g = $("#gBase"); g.innerHTML = "";
  sel("polygon", { points: pts(hull(BUILDINGS.filter((b) => b.kind !== "faculty").flatMap((b) => b.poly))), class: "campus", "stroke-width": 40, "stroke-linejoin": "round" }, g);
  sel("ellipse", { cx: 790, cy: 400, rx: 70, ry: 45, class: "lawn", transform: "rotate(-30 790 400)" }, g);
  CR.streets.forEach(([name, line], i) => { const d = "M" + line.map((p) => p.join(",")).join("L"); sel("path", { d, class: "rd0", "stroke-width": 16 }, g); sel("path", { d, class: "rd1", "stroke-width": 12, id: "st" + i }, g); });
  CR.streets.forEach(([name], i) => { if (!name) return; const te = sel("text", { class: "rdt", dy: "3.5", "font-size": 9 }, g); sel("textPath", { href: "#st" + i, startOffset: "35%" }, te).textContent = tx(name, S.lang); });
  CR.parking.forEach((p) => { sel("polygon", { points: pts(p), class: "pk" }, g); const [x, y] = cen(p); if (!GATES.some((n) => Math.hypot(n.p[0] - x, n.p[1] - y) < 40)) sel("text", { x, y, class: "pkt", "font-size": 14 }, g).textContent = "P"; });
  const gw = $("#gWalk"); gw.innerHTML = "";
  CR.edges.split(" ").forEach((e) => { const [a, b] = e.split("-"); sel("line", { x1: NODE[a].p[0], y1: NODE[a].p[1], x2: NODE[b].p[0], y2: NODE[b].p[1], class: "walk" }, gw); });
  BUILDINGS.forEach((b) => { const n = NODE[b.node].p; sel("line", { x1: n[0], y1: n[1], x2: b.ent[0], y2: b.ent[1], class: "walk" }, gw); });
}
function drawCampus() {
  const gs = $("#gShadow"), g = $("#gBuild"); gs.innerHTML = ""; g.innerHTML = "";
  const stopB = new Set((S.plan?.croute?.stops || []).map((s) => s.b));
  BUILDINGS.forEach((b) => {
    sel("polygon", { points: pts(b.poly), class: "shd", transform: "translate(2.5,3.5)" }, gs);
    const p = sel("polygon", { points: pts(b.poly), class: `b ${b.kind}${b.id === S.sel ? " sel" : stopB.has(b.id) ? " stop" : ""}`, "data-id": b.id }, g);
    sel("title", {}, p).textContent = `${b.number}. ${tx(b.name, S.lang)}`;
  });
  drawCampusScaled();
}
const ck = () => { const r = csvg.getBoundingClientRect(); return Math.min(r.width / S.cview.w, r.height / S.cview.h) || 1; };
function drawCampusScaled() {
  drawSatSoon();
  const K = ck(), gm = $("#gMark"), gl = $("#gLbl");
  gm.innerHTML = ""; gl.innerHTML = "";
  // влезовите и паркингот: допир го избира почетокот на рутата
  GATES.forEach((n) => { const lb = gateName(n.id, S.lang, true), w = (lb.length * 6.6 + 14) / K, h = 20 / K, g = sel("g", { class: `gate${n.id === S.gate ? " on" : ""}`, "data-gate": n.id, transform: `translate(${n.p[0] - w / 2},${n.p[1] - h / 2})`, style: "cursor:pointer" }, gm); sel("rect", { width: w, height: h, rx: h / 2 }, g); sel("text", { x: 7 / K, y: h / 2, "font-size": 11 / K }, g).textContent = lb; sel("title", {}, g).textContent = gateName(n.id, S.lang); });
  const showL = K >= 1.25;
  BUILDINGS.forEach((b) => {
    const [x, y] = cen(b.poly), s = b.id === S.sel, em = b.id === "B05", r = (s ? 13 : 10) / K;
    const g = sel("g", { class: `badge${em ? " em" : ""}`, "data-id": b.id, transform: `translate(${x},${y})`, style: "cursor:pointer" }, gl);
    sel("circle", { r }, g); sel("text", { "font-size": (s ? 13 : 10.5) / K }, g).textContent = em ? "+" : b.number;
    if (showL || s) sel("text", { x, y: y + r + 11 / K, class: "lbl", "font-size": (s ? 13.5 : 11) / K }, gl).textContent = tx(b.short, S.lang);
  });
  const g = $("#gRoute"); g.innerHTML = "";
  const cr = S.plan?.croute;
  if (cr && cr.P.length > 1) {
    const d = "M" + cr.P.map((p) => p.join(",")).join("L");
    sel("path", { d, class: "r0" }, g); sel("path", { d, class: "r1" }, g); sel("path", { d, class: "r2" }, g);
    sel("circle", { cx: cr.P[0][0], cy: cr.P[0][1], r: 7 / K, class: "start" }, g);
  }
  if (cr) {
    const seen = {};
    cr.stops.forEach((s) => { const [x, y] = cen(CB[s.b].poly), k = (seen[s.b] = (seen[s.b] || 0) + 1) - 1, gg = sel("g", { class: "stopn", transform: `translate(${x - 16 / K + k * 22 / K},${y - 22 / K})` }, g); sel("circle", { r: 11 / K }, gg); sel("text", { "font-size": 12 / K }, gg).textContent = s.n; });
  }
  if (S.live.on) drawLiveCampus();
}
function setCView(v) { const r = csvg.getBoundingClientRect(), asp = r.width / r.height || 1.3; v.w = Math.max(70, Math.min(CW * 1.6, v.w)); v.h = v.w / asp; S.cview = v; csvg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`); drawCampusScaled(); }
function cfit() { const r = csvg.getBoundingClientRect(), asp = r.width / r.height || 1.3, bx = [130, 20, 830, 650]; let w = bx[2] - bx[0], h = bx[3] - bx[1]; if (w / h < asp) w = h * asp; else h = w / asp; setCView({ x: (bx[0] + bx[2]) / 2 - w / 2, y: (bx[1] + bx[3]) / 2 - h / 2, w }); }
function czoom(f, cx, cy) { const v = S.cview, nw = Math.max(70, Math.min(CW * 1.6, v.w * f)), r = nw / v.w; setCView({ x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r, w: nw }); }
function cframe(P) { const r = csvg.getBoundingClientRect(), asp = r.width / r.height || 1.3, xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), pad = 60; const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad; let w = x1 - x0, h = y1 - y0; if (w / h < asp) w = h * asp; w = Math.max(w, 260); setCView({ x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - w / asp / 2, w }); }
const toSvg = (e) => { const p = csvg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(csvg.getScreenCTM().inverse()); };
function frameRoute() { const cr = S.plan?.croute; if (cr && cr.P.length) cframe([...cr.P, ...cr.stops.flatMap((s) => CB[s.b].poly)]); }
$("#zIn").addEventListener("click", () => livePause());
$("#zOut").addEventListener("click", () => livePause());
$("#zFit").addEventListener("click", () => livePause());
$("#zIn").addEventListener("click", () => czoom(0.7, S.cview.x + S.cview.w / 2, S.cview.y + S.cview.h / 2));
$("#zOut").addEventListener("click", () => czoom(1 / 0.7, S.cview.x + S.cview.w / 2, S.cview.y + S.cview.h / 2));
$("#zFit").addEventListener("click", cfit);
$("#toCountry").addEventListener("click", () => { S.country = true; showStage("country"); map.setView([41.6, 21.7], 8); });
csvg.addEventListener("wheel", (e) => { e.preventDefault(); livePause(); const p = toSvg(e); czoom(e.deltaY > 0 ? 1.15 : 1 / 1.15, p.x, p.y); }, { passive: false });
const ptr = new Map(); let drag = null;
csvg.addEventListener("pointerdown", (e) => {
  csvg.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; drag = { kind: "pinch", d: Math.hypot(a.x - b.x, a.y - b.y) }; return; }
  drag = { kind: "pan", x: e.clientX, y: e.clientY, v: { ...S.cview }, moved: false, target: e.target };
});
csvg.addEventListener("pointermove", (e) => {
  if (!ptr.has(e.pointerId)) return; ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!drag) return;
  if (drag.kind === "pinch" && ptr.size === 2) { livePause(); const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), c = toSvg({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }); czoom(drag.d / d, c.x, c.y); drag.d = d; return; }
  if (drag.kind === "pan") { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; csvg.classList.add("pan"); livePause(); } if (drag.moved) { const K = ck(); setCView({ x: drag.v.x - dx / K, y: drag.v.y - dy / K, w: drag.v.w }); } }
});
const cup = (e) => {
  ptr.delete(e.pointerId); csvg.classList.remove("pan");
  if (drag?.kind === "pan" && !drag.moved && drag.target.closest("[data-gate]")) setGate(drag.target.closest("[data-gate]").dataset.gate);
  else if (drag?.kind === "pan" && !drag.moved) { const g = drag.target.closest("[data-id]"); if (g) showBuildingCard(g.dataset.id); else { S.sel = null; $("#bCard").hidden = true; drawCampus(); } }
  if (ptr.size === 0) drag = null;
};
csvg.addEventListener("pointerup", cup); csvg.addEventListener("pointercancel", cup);
let lastAsp = 0;
const cro = new ResizeObserver(() => { if (S.stage !== "campus") return; const r = csvg.getBoundingClientRect(); if (!r.width) return; const asp = r.width / r.height; if (!S.cfit || Math.abs(asp - lastAsp) > 0.05) { lastAsp = asp; S.cfit = true; if (S.plan?.croute) frameRoute(); else cfit(); } else setCView({ ...S.cview }); });
cro.observe(csvg);
function showBuildingCard(id) {
  S.sel = id; drawCampus();
  const b = CB[id], L_ = t(), all = b.floors.flatMap((f) => f.units.flatMap((u) => u.ctrs)), openN = all.filter((c) => ctrStatus(c).open).length;
  $("#bCard").hidden = false;
  $("#bCard").innerHTML = `<h2>${b.number}. ${esc(tx(b.name, S.lang))}</h2>${all.length ? `<p>${esc(L_.openCount(openN, all.length))}</p>` : `<p>${esc(L_.noFloors)}</p>`}
    <div class="acts">${b.floors.length ? `<button class="btn red" data-act="dir">${ico("walk")}${L_.dirHere}</button><button class="btn" data-act="in">${ico("bld")}${L_.seeIn}</button>` : ""}</div>`;
}
$("#bCard").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b || !S.sel) return;
  const bld = CB[S.sel], loc = { b: bld.id, level: bld.floors[0].level, ui: 0, ctr: bld.floors[0].units[0]?.ctrs[0]?.id || null };
  if (b.dataset.act === "dir") { goTo(loc); frameRoute(); toastPlanReady(); }
  else { S.inB = bld.id; S.inLevel = loc.level; S.inUnit = null; setTab("inside"); }
});
function toastPlanReady() { if (!desktop()) toast(S.plan.summary); }

// ---------- локација во живо (js/live-location.js + js/live-map.js) ----------
// Од географски координати во координати на мапата на кампусот: афина трансформација од влезовите со позната локација.
const GEO = (() => {
  const P = Object.values(NODE).filter((n) => n.lat && n.lng);
  if (P.length < 3) return null;
  const mLat = P.reduce((a, n) => a + n.lat, 0) / P.length, mLng = P.reduce((a, n) => a + n.lng, 0) / P.length;
  const row = (lat, lng) => [1, lng - mLng, lat - mLat];
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const fit = (vals) => { // најмали квадрати: (AᵀA) c = Aᵀv, решено со Крамер
    const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
    P.forEach((n, i) => { const r = row(n.lat, n.lng); for (let a = 0; a < 3; a++) { v[a] += r[a] * vals[i]; for (let b = 0; b < 3; b++) M[a][b] += r[a] * r[b]; } });
    const D = det(M);
    return [0, 1, 2].map((k) => det(M.map((r, i) => r.map((x, j) => (j === k ? v[i] : x)))) / D);
  };
  const cx = fit(P.map((n) => n.p[0])), cy = fit(P.map((n) => n.p[1]));
  return (lat, lng) => { const r = row(lat, lng); return [r[0] * cx[0] + r[1] * cx[1] + r[2] * cx[2], r[0] * cy[0] + r[1] * cy[1] + r[2] * cy[2]]; };
})();
const LV = window.EveryStepLive;

// ---------- сателитски приказ ----------
// Мапата на кампусот е свртена кон север и е во размер (mpp m по единица), па сателитските плочки
// (Web Mercator) се ставаат директно под цртежот преку GEO. На мапата на Македонија плочките се менуваат.
const SAT_URL = CFG.satUrl || "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const satTiles = L.tileLayer(SAT_URL, { maxZoom: 19, maxNativeZoom: 19, className: "sat-tiles", attribution: "Tiles &copy; Esri &mdash; Esri, Maxar, Earthstar Geographics" });
S.sat = store.get("sat", false);
const tileX = (lng, z) => ((lng + 180) / 360) * 2 ** z;
const tileY = (lat, z) => { const r = (lat * Math.PI) / 180; return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z; };
const tileLng = (x, z) => (x / 2 ** z) * 360 - 180;
const tileLat = (y, z) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;
const GEOINV = (() => { // SVG (x, y) → [lat, lng], обратно од GEO
  if (!GEO) return null;
  const n = Object.values(NODE).find((q) => q.lat), d = 1e-3, b = GEO(n.lat, n.lng), ex = GEO(n.lat, n.lng + d), ey = GEO(n.lat + d, n.lng);
  const a1 = ex[0] - b[0], a2 = ex[1] - b[1], b1 = ey[0] - b[0], b2 = ey[1] - b[1], D = a1 * b2 - b1 * a2;
  return (x, y) => { const u = x - b[0], v = y - b[1]; return [n.lat + ((a1 * v - a2 * u) / D) * d, n.lng + ((u * b2 - v * b1) / D) * d]; };
})();
const satDone = new Set();
function drawSat() {
  if (!S.sat || !GEO || !GEOINV) return;
  const g = $("#gSat"), v = S.cview, z = v.w < 420 ? 19 : 18;
  // z18 за целиот кампус (еднаш), z19 само за делот што се гледа кога е зумирано
  const box = z === 18 ? [-200, -200, CW + 200, CH + 200] : [v.x - 60, v.y - 60, v.x + v.w + 60, v.y + v.h + 60];
  const nw = GEOINV(box[0], box[1]), se = GEOINV(box[2], box[3]);
  const x0 = Math.floor(tileX(nw[1], z)), x1 = Math.floor(tileX(se[1], z)), y0 = Math.floor(tileY(nw[0], z)), y1 = Math.floor(tileY(se[0], z));
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > 160) return;
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    const key = `${z}/${x}/${y}`; if (satDone.has(key)) continue; satDone.add(key);
    const p0 = GEO(tileLat(y, z), tileLng(x, z)), px = GEO(tileLat(y, z), tileLng(x + 1, z)), py = GEO(tileLat(y + 1, z), tileLng(x, z));
    const m = [px[0] - p0[0], px[1] - p0[1], py[0] - p0[0], py[1] - p0[1], p0[0], p0[1]].map((q) => +q.toFixed(3));
    // мало преклопување за да не се гледаат шевови меѓу плочките
    sel("image", { href: SAT_URL.replace("{z}", z).replace("{x}", x).replace("{y}", y), x: -0.004, y: -0.004, width: 1.008, height: 1.008, preserveAspectRatio: "none", transform: `matrix(${m.join(" ")})`, class: "z" + z }, g);
  }
}
var satT = 0; // var/function: drawCampusScaled (погоре) може да ја повика пред оваа линија
function drawSatSoon() { if (!S.sat) return; clearTimeout(satT); satT = setTimeout(drawSat, 250); }
function setSat(on) {
  S.sat = on; store.set("sat", on);
  csvg.classList.toggle("sat", on);
  $("#satAttr").hidden = !on; $("#satAttr").textContent = t().satAttr;
  $$(".sat-btn").forEach((b) => { b.setAttribute("aria-pressed", String(on)); const l = on ? t().satOff : t().sat; b.setAttribute("aria-label", l); b.title = l; b.querySelector("use").setAttribute("href", on ? "#i-map" : "#i-sat"); });
  if (on) { if (streetTiles) map.removeLayer(streetTiles); satTiles.addTo(map); drawSat(); }
  else { map.removeLayer(satTiles); if (streetTiles && !map.hasLayer(streetTiles)) streetTiles.addTo(map); }
}
$$(".sat-btn").forEach((b) => b.addEventListener("click", () => setSat(!S.sat)));
const liveLayer = LV.createLeafletLiveLayer(map, { zoom: 17, isFollowing: () => S.live.follow && S.stage === "country", onUserMove: () => livePause() });
const liveCtl = LV.mountLiveControls({ buttons: [$("#liveBtn"), $("#liveBtn2")], bar: $("#liveBar"), onStart: liveStart, onStop: () => tracker.stop(), onRecenter: liveRecenter });
const tracker = LV.createLiveLocation({ maxAccuracy: 50, minInterval: 1000, onUpdate: liveUpdate, onError: liveError, onStatus: liveStatus });
const live = { labels() { liveCtl.labels({ live: t().live, recenter: t().recenter, stop: t().liveStop }); if (S.live.on && S.live.last) liveCtl.set({ text: t().liveOn(S.live.last.acc) }); } };
const inCampus = (q) => q[0] > -150 && q[0] < CW + 150 && q[1] > -150 && q[1] < CH + 150;
function liveStart() {
  if (!tracker.start()) return;
  S.live.on = true; S.live.follow = true; S.live.last = null; S.live.outWarned = false; S.live.meDone = false; S.live.framed = false; S.live.wasIn = null;
  if (meMarker) { meMarker.remove(); meMarker = null; }
  liveCtl.set({ active: true, following: true, text: t().liveWait, warn: false });
}
function liveStatus(state, info) {
  if (state === "waiting") liveCtl.set({ text: t().liveWait, warn: false });
  else if (state === "weak") liveCtl.set({ text: t().liveWeak(info.acc), warn: true });
  else if (state === "ok" && liveCtl.state.warn) liveCtl.set({ text: t().liveOn(info.acc), warn: false });
  else if (state === "stopped") {
    const last = S.live.last;
    S.live.on = false; S.live.last = null;
    liveLayer.clear(); $("#gLive").innerHTML = ""; guideTo(null);
    if (last) setMe(last.lat, last.lng, true); // по „Стоп“ почетокот не се менува
    liveCtl.set({ active: false, following: true, text: "", warn: false });
  }
}
function liveError(code) {
  if (code === "denied") toast(t().geoDenied, 7000);
  else if (code === "unsupported") toast(t().geoNone, 6000);
  else if (code === "insecure") toast(t().geoHttps, 6000);
  else liveCtl.set({ text: code === "timeout" ? t().geoTimeout : t().geoOff, warn: true });
}
function liveUpdate(p) {
  S.live.last = p; S.me = { lat: p.lat, lng: p.lng };
  meMoved(!S.live.meDone); S.live.meDone = true;
  const first = !S.live.framed;
  if (first) { S.live.framed = true; S.live.follow = false; liveCtl.set({ following: false }); }
  guideTo(p);
  liveLayer.draw(p);
  drawLiveCampus();
  liveCtl.set({ text: t().liveOn(p.acc), warn: false });
  // кога ќе стигнете од градот во кампусот, мапата сама се префрла на рутата во кампусот
  const qin = GEO && S.inst?.model === "campus" ? inCampus(GEO(p.lat, p.lng)) : false;
  const arrived = S.live.wasIn === false && qin; S.live.wasIn = qin;
  if (first || arrived) { overview(p); return; }
  if (S.stage !== "campus" || !S.live.follow) return;
  const q = GEO && GEO(p.lat, p.lng);
  if (q && inCampus(q)) { cfollow(q); return; }
  // надвор од кампусот: следењето продолжува на мапата на Македонија
  if (!S.live.outWarned) { S.live.outWarned = true; toast(t().outCampus, 5000); }
  S.country = true; showStage("country");
}
// ---------- преглед: од мене до избраното место ----------
// Испрекината линија (по права линија) од вашата локација до институцијата на мапата на Македонија.
let guide = null;
function guideTo(me) {
  const d = S.place?.coords, q = me && GEO && S.inst?.model === "campus" ? GEO(me.lat, me.lng) : null;
  if (!me || !d || (q && inCampus(q))) { if (guide) { guide.remove(); guide = null; } return; }
  const ll = [[me.lat, me.lng], d];
  if (guide) guide.setLatLngs(ll); else guide = L.polyline(ll, { className: "lv-guide", interactive: false }).addTo(map);
}
// Мапата сама ја покажува рутата: во кампусот целата рута до целта, надвор вие и институцијата заедно.
function overview(me) {
  const q = GEO && S.inst?.model === "campus" ? GEO(me.lat, me.lng) : null;
  if (q && inCampus(q)) {
    S.country = false;
    if (S.tab === "map") showStage("campus");
    requestAnimationFrame(() => { if (S.plan?.croute?.P.length) frameRoute(); else cfit(); });
    return;
  }
  const d = S.place?.coords; if (!d) return;
  if (S.inst?.model === "campus" && S.live.on && !S.live.outWarned) { S.live.outWarned = true; toast(t().outCampus, 5000); }
  S.country = true;
  if (S.tab === "map") showStage("country");
  requestAnimationFrame(() => map.fitBounds(L.latLngBounds([[me.lat, me.lng], d]), { padding: [70, 70], maxZoom: 16 }));
}
function livePause() {
  cAnim++; // запри ја анимацијата на камерата
  if (!S.live.on || !S.live.follow) return;
  S.live.follow = false; liveCtl.set({ following: false });
}
function liveRecenter() {
  S.live.follow = true; liveCtl.set({ following: true });
  const p = S.live.last; if (!p) return;
  if (S.stage === "campus" && GEO) { const q = GEO(p.lat, p.lng); if (inCampus(q)) cfollow(q, true); else { S.country = true; showStage("country"); } }
  else liveLayer.recenter(p);
}
// Сина точка, круг за точноста, стрелка за правецот и изоден пат на мапата на кампусот.
function drawLiveCampus() {
  const g = $("#gLive"); if (!g) return;
  g.innerHTML = "";
  const p = S.live.last; if (!S.live.on || !p || !GEO) return;
  const K = ck(), q = GEO(p.lat, p.lng);
  if (p.path?.length > 1) sel("polyline", { points: p.path.map((x) => GEO(x.lat, x.lng).join(",")).join(" "), class: "lv-trail" }, g);
  sel("circle", { cx: q[0], cy: q[1], r: Math.max(p.acc / MPP, 8 / K), class: "lv-acc" }, g);
  if (p.heading != null) {
    // правецот на екранот: проекција на точка 10 м напред
    const h = (p.heading * Math.PI) / 180, a = GEO(p.lat + (Math.cos(h) * 10) / 111320, p.lng + (Math.sin(h) * 10) / (111320 * Math.cos((p.lat * Math.PI) / 180)));
    const ang = (Math.atan2(a[1] - q[1], a[0] - q[0]) * 180) / Math.PI + 90;
    sel("path", { d: `M0,${-19 / K} L${7 / K},${-9 / K} L${-7 / K},${-9 / K} Z`, class: "lv-arrow", transform: `translate(${q[0]},${q[1]}) rotate(${ang})` }, g);
  }
  sel("circle", { cx: q[0], cy: q[1], r: 8 / K, class: "lv-dot" }, g);
}
// Камерата на кампусот мазно оди до точката (без скокови), со зум погоден за пешачење.
let cAnim = 0;
function cfollow(q, force) {
  const v0 = { ...S.cview }, w1 = force ? 260 : Math.min(Math.max(v0.w, 180), 340), v1 = { x: q[0] - w1 / 2, y: q[1] - (w1 / ((v0.w / v0.h) || 1.3)) / 2, w: w1 };
  const id = ++cAnim, t0 = performance.now(), D = 700;
  const step = (now) => {
    if (id !== cAnim) return;
    const k = Math.min(1, (now - t0) / D), e = 1 - (1 - k) ** 3;
    setCView({ x: v0.x + (v1.x - v0.x) * e, y: v0.y + (v1.y - v0.y) * e, w: v0.w + (v1.w - v0.w) * e });
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------- избор на место ----------
async function selectPlace(id, { quiet = false } = {}) {
  const p = PLACES.find((x) => x.id === id) || PLACES[0];
  S.place = p; S.inst = p.indoor ? INSTS[p.id] || null : null; S.plan = null; S.route = []; S.stops = []; S.found = null; S.sel = null;
  store.set("place", p.id);
  $("#placeName").textContent = nameOf(p);
  // Копчето за итна помош 194 се гледа само кога е избрана болница.
  $(".top .sos").hidden = p.type !== "hospital";
  drawMarkers();
  if (guide) guideTo(S.me);
  if (S.inst?.model === "bldg") { S.floor = 0; }
  if (S.inst?.model === "campus") { S.inB = "B07"; S.inLevel = 0; S.inUnit = null; }
  renderQuick(); renderPlan(); renderRouteBox();
  if (!quiet && S.stage === "country" && $("#map").clientWidth) map.setView(p.coords, Math.max(map.getZoom(), 11));
  if (S.stage === "inside") drawInside();
  if (S.stage === "campus") { if (S.inst?.model !== "campus") showStage("country"); else drawCampus(); }
}
function renderPlaces() {
  const q = norm($("#plSearch").value.trim()), L_ = t();
  const items = PLACES.filter((p) => !q || norm([p.name.mk, p.name.sq, p.name.en, p.city].join(" ")).includes(q));
  $("#plist").innerHTML = items.length ? items.map((p) => `<li><button data-id="${esc(p.id)}"><span class="ico">${ICON[p.type] || "•"}</span><span><b>${esc(nameOf(p))}</b><small>${esc(p.city || "")}</small></span><span class="chip${p.indoor ? " ok" : ""}">${p.indoor ? L_.indoor : L_.soon}</span></button></li>`).join("") : `<li class="empty">${L_.noRes}</li>`;
}
$("#placeBtn").addEventListener("click", () => { $("#plSearch").value = ""; renderPlaces(); $("#placeDlg").showModal(); });
$("#plSearch").addEventListener("input", renderPlaces);
$("#plist").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (!b) return; $("#placeDlg").close(); selectPlace(b.dataset.id); if (!PLACES.find((p) => p.id === b.dataset.id).indoor) toast(t().soonPlace); });
$$("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
$$("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

// ---------- почетна: брзи избори и прашање ----------
function renderQuick() {
  const type = S.place?.type === "administration" ? "administration" : "hospital";
  $("#quick").innerHTML = t().tiles[type].map(([label, icon, q]) => `<button type="button" data-q="${esc(q)}">${ico(icon)}${esc(label)}</button>`).join("");
}
// ---------- почетна: од каде доаѓате (влез или паркинг) и каде одите ----------
const START_IDS = ["G1", "G2", "G3", "GP"].filter((id) => NODE[id]);
function renderRouteBox() {
  const box = $("#routeBox"), on = S.inst?.model === "campus";
  box.hidden = !on;
  if (!on) return;
  const L_ = t();
  $("#fromChips").innerHTML = [...(NODE.ME ? [["ME", L_.fromMe, "nav"]] : []), ["", L_.fromAuto, "loc"], ...START_IDS.map((id) => [id, gateName(id, S.lang, true), id === "GP" ? "car" : "pin"])]
    .map(([id, label, icon]) => `<button type="button" role="radio" aria-checked="${(S.gate || "") === id}" data-gate="${id}" title="${esc(id ? gateName(id, S.lang) : label)}">${ico(icon)}${esc(label)}</button>`).join("");
  const cur = $("#toSel").value;
  $("#toSel").innerHTML = `<option value="">${esc(L_.toPh)}</option>` + BUILDINGS.filter((b) => b.floors.length).sort((a, c) => a.number - c.number).map((b) =>
    `<optgroup label="${b.number}. ${esc(tx(b.short, S.lang))}">${b.floors.flatMap((f) => f.units.map((u, ui) => `<option value="${b.id}|${f.level}|${ui}">${esc(tx(u.name, S.lang))} · ${esc(fl(f.level))}</option>`)).join("")}</optgroup>`).join("");
  $("#toSel").value = cur;
}
// ---------- рута од мојата локација ----------
// Кога локацијата е позната и е во кампусот, „ME“ е почетна точка поврзана со трите најблиски јазли
// на патеките (само излезни врски, за други рути да не минуваат низ неа).
let meRouteAt = null, meRouteT = 0;
function updateMeNode() {
  const q = S.me && GEO ? GEO(S.me.lat, S.me.lng) : null;
  if (!q || q[0] < -60 || q[0] > CW + 60 || q[1] < -60 || q[1] > CH + 60) { delete NODE.ME; delete ADJ.ME; return false; }
  NODE.ME = { id: "ME", p: q, gate: "Мојата локација", me: true };
  ADJ.ME = Object.keys(ADJ).filter((id) => id !== "ME").map((id) => [id, Math.hypot(NODE[id].p[0] - q[0], NODE[id].p[1] - q[1])]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  return true;
}
function rerouteAll() {
  if (!S.plan?.croute) return;
  recroute(S.plan); if (S.planOrig?.plan && S.planOrig.plan !== S.plan) recroute(S.planOrig.plan);
}
// switchTo: нова локација (копче, клик на мапата, прв податок при следење) ја прави почетна точка.
function meMoved(switchTo) {
  const had = !!NODE.ME, on = updateMeNode();
  if (!on) { if (S.gate === "ME") { S.gate = null; renderRouteBox(); } else if (had) renderRouteBox(); return; }
  if (switchTo || (!had && S.live.on)) {
    const was = S.gate; S.gate = "ME"; meRouteAt = { ...S.me }; meRouteT = Date.now();
    renderRouteBox(); rerouteAll();
    if (S.plan?.croute) { renderPlan(); if (S.stage === "campus") drawCampus(); }
    if (was !== "ME") toast(t().startAt(t().fromMe), 2500);
    return;
  }
  if (!had) renderRouteBox();
  // додека се движите: рутата се пресметува одново на секои ~15 м (најмногу на 8 с), само на мапата
  if (S.gate !== "ME" || !S.plan?.croute || !meRouteAt) return;
  if (haversineKm([meRouteAt.lat, meRouteAt.lng], [S.me.lat, S.me.lng]) * 1000 < 15 || Date.now() - meRouteT < 8000) return;
  meRouteAt = { ...S.me }; meRouteT = Date.now();
  rerouteAll();
  if (S.stage === "campus") drawCampus();
}
// Нов почеток: се паметат на уредот, а рутата на екранот се пресметува одново.
function setGate(id) {
  S.gate = id && NODE[id] ? id : null;
  store.set("gate", S.gate === "ME" ? null : S.gate); // „мојата локација“ не се памети (застарува)
  renderRouteBox();
  if (S.plan?.croute) {
    if (S.gate) { recroute(S.plan); if (S.planOrig?.plan && S.planOrig.plan !== S.plan) recroute(S.planOrig.plan); }
    renderPlan();
    if (S.stage === "campus") { drawCampus(); frameRoute(); }
  } else if (S.stage === "campus") drawCampusScaled();
  if (S.gate) toast(t().startAt(gateName(S.gate, S.lang)), 2500);
}
$("#fromChips").addEventListener("click", (e) => { const b = e.target.closest("[data-gate]"); if (b) setGate(b.dataset.gate); });
$("#toSel").addEventListener("change", (e) => {
  if (!e.target.value || !S.inst) return;
  const [b, level, ui] = e.target.value.split("|"), u = CB[b].floors.find((f) => f.level === Number(level)).units[Number(ui)];
  goTo({ b, level: Number(level), ui: Number(ui), ctr: u.ctrs[0]?.id || null }, true);
});
// Насоки до едно место во кампусот (од картичка на зграда, „Внатре“ или изборот „Каде одите?“)
function goTo(loc, show = false) {
  stopReading();
  applyPlan({ plan: planToCampus(S.inst, loc, S.me), source: "local" }, { show });
  S.planOrig = { plan: S.plan, source: "local", keep: false };
}

$("#quick").addEventListener("click", (e) => { const b = e.target.closest("[data-q]"); if (b) { $("#msg").value = b.dataset.q; runPlan(b.dataset.q, { local: true }); } });
$("#msg").value = store.get("draft", "");
$("#msg").addEventListener("input", () => store.set("draft", $("#msg").value));
$("#msg").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#ask").requestSubmit(); } });
$("#ask").addEventListener("submit", (e) => { e.preventDefault(); const m = $("#msg").value.trim(); if (m) runPlan(m); else $("#msg").focus(); });

function runPlan(message, { voice = false, local = false } = {}) {
  if (!S.inst) { renderSoon(); return; }
  stopReading();
  $("#result").innerHTML = `<div class="spin"><i></i>${esc(t().thinking)}</div>`;
  $("#go").disabled = true;
  const lang = S.lang;
  const get = AI.on && !local && !isEmergency(message) ? aiPlan(message, voice) : new Promise((res) => setTimeout(() => res(planOffline(message, S.inst, S.me, S.prefs)), 150));
  get.then(async (data) => {
    if (data.plan.institution_id && data.plan.institution_id !== S.inst.id) selectPlace(data.plan.institution_id, { quiet: true });
    S.planOrig = data.keep ? S.planOrig : { ...data, keep: false };
    if (lang !== "mk" && AI.on) {
      if (data.plan.emergency) {
        // итен случај: веднаш на екран, преводот доаѓа потоа
        applyPlan(data, { voice: false });
        const shown = S.plan, tp = await translatePlan(data.plan, lang);
        if (S.plan === shown) applyPlan({ ...data, plan: tp }, { voice, show: false });
        return;
      }
      const sp = $("#result .spin"); if (sp) sp.lastChild.textContent = t().translating;
      if (data.keep && S.plan?.translated === lang) data.plan.translated = lang;
      data = { ...data, plan: await translatePlan(data.plan, lang) };
    }
    applyPlan(data, { voice, show: !data.keep });
    store.set("draft", "");
  }).catch((err) => {
    console.error(err);
    $("#result").innerHTML = `<p class="sosbox" style="background:var(--warnsoft);color:var(--ink)">${esc(t().err)}</p>`;
  }).finally(() => { $("#go").disabled = false; });
}
// По промена на јазикот, насоките на екранот се прикажуваат на новиот јазик.
async function relangPlan() {
  const o = S.planOrig;
  if (!o || !S.plan) return;
  stopReading();
  if (S.lang === "mk" || !AI.on) { applyPlan({ ...o, plan: { ...o.plan, ai: S.lang === (o.plan.aiLang || "mk") ? o.plan.ai : null } }, { show: false }); return; }
  $("#result").innerHTML = `<div class="spin"><i></i>${esc(t().translating)}</div>`;
  const src = { ...o.plan, ai: o.plan.aiLang === S.lang ? o.plan.ai : null };
  const tp = await translatePlan(src, S.lang);
  applyPlan({ ...o, plan: tp }, { show: false });
}
function renderSoon() { $("#result").innerHTML = `<div class="res"><p class="summary">${esc(t().soonPlace)}</p><button class="btn red" id="pickPlace">${ico("pin")}${esc(t().choose)}</button></div>`; }
function applyPlan(data, { voice = false, show = true } = {}) {
  S.plan = data.plan; S.source = data.source;
  buildRoute(); renderPlan();
  if (S.plan.croute) { S.sel = null; $("#bCard").hidden = true; if (S.stage === "campus") { drawCampus(); frameRoute(); } }
  const first = S.plan.steps.find((s) => s.loc || s.map_node_id);
  if (first?.loc) { S.inB = first.loc.b; S.inLevel = first.loc.level; S.inUnit = first.loc.ui; }
  if (first?.map_node_id) S.floor = first.floor ?? 0;
  if (desktop() && show && S.plan.steps.length && S.tab !== "home") showStage(S.plan.croute ? "campus" : "inside");
  if (S.stage === "inside") drawInside();
  $("#intro").hidden = true;
  // По „Најди пат“: менито само се спушта до „Покажи го патот“ (кај итни случаи до врвот на одговорот).
  const go = !S.plan.emergency && $("#showRoute");
  if (go) requestAnimationFrame(() => go.scrollIntoView({ block: "center", behavior: "smooth" }));
  else if (S.plan.emergency || !desktop()) $("#result").scrollIntoView({ block: "start", behavior: "smooth" });
  if (voice && S.prefs.voice_out) readPlan(0);
}
function buildRoute() {
  S.route = []; S.stops = [];
  if (!S.plan || S.inst?.model !== "bldg") return;
  const steps = S.plan.steps.filter((s) => s.map_node_id);
  S.stops = steps.map((s) => ({ id: s.map_node_id, n: s.order }));
  if (!steps.length) return;
  const fr = S.inst.floors.flatMap((f) => f.rooms.map((r) => ({ r, level: f.level }))).find((x) => x.r.id === steps[0].map_node_id);
  const first = fr ? (fr.level === 0 ? doorOf(fr.r) : { x: LIFT_X }) : null;
  const ent = pickEntrance(S.inst, S.plan.route_to_institution?.entrance, S.prefs.step_free, first);
  S.route = routeThrough(S.inst, ent.id, S.stops.map((s) => s.id), S.prefs.step_free);
}

function renderPlan() {
  const p = S.plan, L_ = t();
  if (!p) { $("#result").innerHTML = ""; $("#intro").hidden = false; return; }
  const mins = p.total_estimate.minutes, r = p.route_to_institution;
  const destCoords = r?.gate && NODE[r.gate]?.lat ? [NODE[r.gate].lat, NODE[r.gate].lng] : S.place?.coords;
  const gm = destCoords && `https://www.google.com/maps/dir/?api=1${S.me ? `&origin=${S.me.lat},${S.me.lng}` : ""}&destination=${destCoords[0]},${destCoords[1]}&travelmode=${{ walk: "walking", bus: "transit", car: "driving" }[r?.mode] || "transit"}`;
  const sp = p.steps.map((s) => stepPlace(s, S.lang));
  const summary = p.goLoc && sp[0] ? `${placeLabel(p.goLoc, S.lang)}: ${sp[0].room}.` : p.summary;
  let h = `<div class="res">`;
  if (p.emergency) h += `<div class="sosbox"><p><b>${esc(L_.emergency)}.</b> ${esc(summary)}</p><p><a href="tel:194">194</a><a href="tel:112">112</a></p></div>`;
  else if (p.ai) h += `<div class="aibox"><span>${esc(L_.assistant)}</span><p>${esc(p.ai)}</p></div><p class="summary sm">${esc(summary)}</p>`;
  else h += `<p class="summary">${esc(summary)}</p>`;
  if (p.clarifying_questions.length) h += `<div class="qs">${p.clarifying_questions.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("")}</div>`;
  if (p.steps.length) {
    if (!p.emergency) h += `<div class="facts"><span><b>${mins ? `~${mins}` : "—"}</b> ${esc(L_.min)} ${mins ? `(${esc(L_.total)})` : ""}</span><span><b>${p.steps.length}</b> ${esc(L_.steps)}</span></div>`;
    h += `<div class="acts"><button class="btn red" id="showRoute">${ico(p.croute ? "map" : "bld")}${esc(L_.showRoute)}</button></div>`;
    h += `<div class="readbar" id="readbar"><button class="btn sm" id="rPlay">${ico("play")}<span>${esc(L_.listen)}</span></button><button class="btn sm" id="rPrev" aria-label="${esc(L_.prev)}">${ico("prev")}</button><button class="btn sm" id="rNext" aria-label="${esc(L_.next)}">${ico("next")}</button></div>`;
    h += `<ol class="steps">${p.steps.map((s, i) => { const x = sp[i], walk = s.walkMin ? L_.walkF(s.walkMin, s.walkM) : s.walk, task = s.go && s.loc ? `${L_.dirHere}: ${placeLabel(s.loc, S.lang)}` : s.task; return `
      <li class="step" data-i="${i}">
        <button class="sh" data-go="${i}"><span class="num">${s.order}</span><span><b>${esc(task)}</b><span class="where">${esc(x.counter ? `${x.counter} · ${x.room}` : x.room)}</span></span>${s.loc || s.map_node_id ? ico("chev") : ""}</button>
        <div class="meta">${x.status ? `<span class="chip ${x.cls}">${esc(x.status)}</span>` : ""}${walk ? `<span class="chip">${ico("walk").replace('class="i"', 'class="i" style="width:16px;height:16px"')} ${esc(walk)}</span>` : ""}</div>
        ${s.documents_needed.length || s.cost || s.where_to_pay || s.processing_time || s.plan_b ? `<details><summary>${esc(L_.more)}</summary>
          ${s.documents_needed.length ? `<p class="small"><b>${esc(L_.bring)}:</b></p><ul class="docs">${s.documents_needed.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
          ${s.cost ? `<p class="small"><b>${esc(L_.cost)}:</b> ${esc(s.cost)}</p>` : ""}${s.where_to_pay ? `<p class="small"><b>${esc(L_.pay)}:</b> ${esc(s.where_to_pay)}</p>` : ""}
          ${s.processing_time ? `<p class="small"><b>${esc(L_.proc)}:</b> ${esc(s.processing_time)}</p>` : ""}${s.plan_b ? `<p class="small"><b>${esc(L_.planB)}:</b> ${esc(s.plan_b)}</p>` : ""}
        </details>` : ""}
      </li>`; }).join("")}</ol>`;
  }
  if (p.pre_visit_checklist.length) h += `<h3>${esc(L_.bring)}</h3><ul class="check">${p.pre_visit_checklist.map((c, i) => `<li><label><input type="checkbox" id="chk${i}"><span>${esc(c)}</span></label></li>`).join("")}</ul><button type="button" class="btn sm" id="copyList" style="margin-top:6px">${esc(L_.copy)}</button>`;
  if (r) h += `<h3>${esc(L_.getThere)}</h3><p class="small" style="color:var(--ink)"><b>${esc(r.gate && NODE[r.gate] ? gateName(r.gate, S.lang) : r.entrance)}</b>${r.instructions ? `<br>${esc(r.instructions)}` : ""}</p>${gm ? `<a class="btn sm" href="${esc(gm)}" target="_blank" rel="noopener">${ico("map")}${esc(L_.gmaps)}</a>` : ""}`;
  const warns = p.croute && !p.emergency ? [L_.roomsSample, ...p.warnings] : p.warnings;
  if (warns.length) h += `<div class="notes"><details><summary>${esc(L_.notes)} (${warns.length})</summary><ul>${warns.map((w) => `<li>${esc(w)}</li>`).join("")}</ul></details></div>`;
  h += `<p class="src">${esc(L_.demo)}${p.last_updated ? ` · ${esc(p.last_updated)}` : ""}</p></div>`;
  $("#result").innerHTML = h;
  $("#intro").hidden = true;
  syncReadbar();
}
$("#result").addEventListener("click", async (e) => {
  const q = e.target.closest("[data-q]");
  if (q) { $("#msg").value = ""; $("#msg").placeholder = q.dataset.q; $("#msg").focus(); return; }
  if (e.target.closest("#pickPlace")) { $("#placeBtn").click(); return; }
  if (e.target.closest("#copyList")) {
    const b = e.target.closest("#copyList");
    try { await navigator.clipboard.writeText(S.plan.pre_visit_checklist.map((c) => "☐ " + c).join("\n")); b.textContent = t().copied; } catch { b.textContent = "—"; }
    return;
  }
  if (e.target.closest("#showRoute")) { if (S.plan.croute) { S.country = false; setTab("map"); frameRoute(); } else setTab("inside"); return; }
  if (e.target.closest("#rPlay")) { if (R.playing) stopReading(); else readPlan(R.i >= 0 ? R.i : 0); return; }
  if (e.target.closest("#rNext")) { stepRead(1); return; }
  if (e.target.closest("#rPrev")) { stepRead(-1); return; }
  const go = e.target.closest("[data-go]");
  if (go) focusStep(Number(go.dataset.go));
});
function focusStep(i) {
  const s = S.plan?.steps[i];
  if (!s) return;
  if (s.loc) { S.inB = s.loc.b; S.inLevel = s.loc.level; S.inUnit = s.loc.ui; S.inCtr = s.loc.ctr; setTab("inside"); }
  else if (s.map_node_id) { S.floor = s.floor ?? 0; S.found = null; setTab("inside"); }
}

// ---------- внатре ----------
function drawInside() {
  const inst = S.inst, L_ = t();
  $("#roomQ").placeholder = L_.roomPh;
  if (!inst) {
    $("#bSel").hidden = true; $("#inTitle").textContent = nameOf(S.place || PLACES[0]); $("#inSub").textContent = L_.inEmpty;
    $("#floors").innerHTML = ""; $("#planBox").innerHTML = `<p class="empty" style="padding:20px">${esc(L_.soonPlace)}</p><div style="padding:0 20px 20px"><button class="btn red" id="pickPlace2">${ico("pin")}${esc(L_.choose)}</button></div>`; $("#inInfo").innerHTML = "";
    return;
  }
  if (inst.model === "campus") return drawInsideCampus();
  $("#bSel").hidden = true;
  $("#inTitle").textContent = nameOf(S.place); $("#inSub").textContent = inst.address || "";
  const inRoute = new Set(S.route.map((p) => p.floor));
  $("#floors").innerHTML = [...inst.floors].reverse().map((f) => `<button data-f="${f.level}" class="${f.level === S.floor ? "on" : ""}${inRoute.has(f.level) ? " has" : ""}">${esc(fl(f.level))}</button>`).join("");
  $("#planBox").innerHTML = `<svg id="bplan" viewBox="-44 0 1088 606" role="img" aria-label="${esc(L_.indoor)}"></svg>`;
  drawFloor($("#bplan"), inst, S.floor, { route: S.route, stops: S.stops, found: S.found, stepFree: S.prefs.step_free });
  if (!S.found) $("#inInfo").innerHTML = "";
}
function drawInsideCampus() {
  const L_ = t(), b = CB[S.inB] || CB.B07;
  $("#bSel").hidden = false;
  $("#bSel").innerHTML = BUILDINGS.filter((x) => x.floors.length).sort((a, c) => a.number - c.number).map((x) => `<option value="${x.id}"${x.id === b.id ? " selected" : ""}>${x.number}. ${esc(tx(x.short, S.lang))}</option>`).join("");
  $("#inTitle").textContent = `${b.number}. ${tx(b.name, S.lang)}`;
  const stops = (S.plan?.steps || []).filter((s) => s.loc?.b === b.id);
  $("#inSub").textContent = stops.length ? stops.map((s) => `${s.order}. ${s.go ? `${L_.dirHere}: ${placeLabel(s.loc, S.lang)}` : s.task}`).join(" · ") : nameOf(S.place);
  if (!b.floors.some((f) => f.level === S.inLevel)) { S.inLevel = b.floors[0].level; S.inUnit = null; }
  const has = new Set(stops.map((s) => s.loc.level));
  $("#floors").innerHTML = b.floors.map((f) => `<button data-f="${f.level}" class="${f.level === S.inLevel ? "on" : ""}${has.has(f.level) ? " has" : ""}">${esc(fl(f.level))}</button>`).join("");
  const f = b.floors.find((x) => x.level === S.inLevel);
  const tgt = S.inUnit ?? stops.find((s) => s.loc.level === S.inLevel)?.loc.ui ?? -1;
  $("#planBox").innerHTML = cplan(b, S.inLevel, tgt);
  $("#inInfo").innerHTML = f.units.map((u, ui) => `<div class="unit${ui === tgt ? " tgt" : ""}" id="unit${ui}"><h3>${esc(tx(u.name, S.lang))}<span>${esc(L_.room)} ${esc(u.room)}</span></h3>
    ${u.ctrs.map((c) => ctrHTML(c)).join("") || `<p class="empty">—</p>`}
    <div class="acts"><button class="btn sm" data-dir="${ui}">${ico("walk")}${esc(L_.dirHere)}</button></div></div>`).join("");
}
function cplan(b, level, ti) {
  const f = b.floors.find((x) => x.level === level); if (!f) return "";
  const rooms = f.units.map((u, i) => ({ n: u.room, t: tx(u.name, S.lang), i })), fill = ["WC", "Чекална", "Магацин", "Ординација"].map((x) => tx(x, S.lang));
  while (rooms.length < 6) rooms.push({ n: "", t: fill[rooms.length % 4], i: -1 });
  const top = rooms.filter((_, i) => i % 2 === 0), bot = rooms.filter((_, i) => i % 2 === 1), Wd = 360, cw = (Wd - 70) / Math.max(top.length, bot.length);
  let s = `<svg viewBox="0 0 ${Wd} 170" role="img" aria-label="${esc(fl(level))}"><rect class="fp-bg" width="${Wd}" height="170" rx="10"/><rect class="fp-core" x="10" y="10" width="50" height="150" rx="6"/><text class="fp-m" x="35" y="60">${esc(t().lift)}</text><text class="fp-m" x="35" y="74">${esc(t().stairs)}</text><rect class="fp-corr" x="60" y="70" width="${Wd - 70}" height="30"/>`;
  if (level === 0) s += `<rect class="fp-ent" x="20" y="152" width="30" height="12" rx="3"/><text class="fp-et" x="35" y="161">${esc(t().entr)}</text>`;
  let qx = 0, qy = 0;
  const box = (r, x, y) => { const hit = r.i >= 0 && r.i === ti; if (hit) { qx = x + cw / 2; qy = y < 70 ? 68 : 102; } const lab = r.t.length > 15 ? r.t.slice(0, 14) + "…" : r.t;
    return `<g class="fp-room${hit ? " hit" : ""}"${r.i >= 0 ? ` data-u="${r.i}"` : ""}><title>${esc(r.t)}</title><rect x="${x + 2}" y="${y}" width="${cw - 4}" height="58" rx="6"/>${r.n ? `<text class="fp-n" x="${x + cw / 2}" y="${y + 24}">${esc(r.n)}</text>` : ""}<text class="fp-t" x="${x + cw / 2}" y="${y + (r.n ? 42 : 34)}">${esc(lab)}</text></g>`; };
  top.forEach((r, i) => (s += box(r, 62 + i * cw, 10))); bot.forEach((r, i) => (s += box(r, 62 + i * cw, 102)));
  if (qx) s += `<path class="fp-path" d="M35 ${level === 0 ? 150 : 85} L35 85 L${qx} 85 L${qx} ${qy}"/><circle class="fp-dot" cx="35" cy="${level === 0 ? 150 : 85}" r="4"/>`;
  return s + "</svg>";
}
function ctrHTML(c) {
  const s = ctrStatus(c, S.lang);
  return `<div class="ctr"><div class="t"><span>${esc(tx(c.name, S.lang))}</span><span class="chip ${s.cls}">${esc(s.text)}</span></div>
    <small>${esc(describeHours(c.hours, S.lang))}${c.price ? ` · ${esc(txPrice(c.price, S.lang))}` : ""}</small></div>`;
}
$("#floors").addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; if (S.inst?.model === "campus") { S.inLevel = Number(b.dataset.f); S.inUnit = null; } else { S.floor = Number(b.dataset.f); S.found = null; } drawInside(); });
$("#bSel").addEventListener("change", (e) => { S.inB = e.target.value; S.inLevel = CB[S.inB].floors[0].level; S.inUnit = null; drawInside(); });
$("#planBox").addEventListener("click", (e) => {
  if (e.target.closest("#pickPlace2")) { $("#placeBtn").click(); return; }
  const u = e.target.closest("[data-u]");
  if (u) { S.inUnit = Number(u.dataset.u); drawInside(); $("#unit" + S.inUnit)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
  const g = e.target.closest(".room");
  if (g) showRoom(g.dataset.id);
});
$("#planBox").addEventListener("keydown", (e) => { if (e.key === "Enter") { const g = e.target.closest(".room"); if (g) showRoom(g.dataset.id); } });
function showRoom(id) {
  const f = S.inst.floors.find((x) => x.rooms.some((r) => r.id === id)), r = f.rooms.find((x) => x.id === id), st = hoursStatus(r.hours, skopjeNow(), S.lang);
  $("#inInfo").innerHTML = `<div class="unit"><h3>${esc(r.name)}<span>${esc(fl(f.level))}</span></h3>${r.hours ? `<div class="ctr"><div class="t"><span>${esc(describeHours(r.hours, S.lang))}</span><span class="chip ${st.open_now ? "ok" : "no"}">${esc(st.text)}</span></div></div>` : ""}</div>`;
}
$("#inInfo").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if ("dir" in d) {
    const bld = CB[S.inB], ui = Number(d.dir), u = bld.floors.find((x) => x.level === S.inLevel).units[ui];
    goTo({ b: bld.id, level: S.inLevel, ui, ctr: u.ctrs[0]?.id || null });
    S.country = false; setTab("map"); frameRoute();
  }
});
$("#roomQ").addEventListener("input", () => {
  const q = $("#roomQ").value.trim();
  if (!S.inst || q.length < 2) return;
  if (S.inst.model === "campus") {
    const nq = norm(q), hit = IDX.find((x) => norm(x.text).includes(nq)) || searchCampus(q);
    if (hit) { S.inB = hit.b; S.inLevel = hit.level; S.inUnit = hit.ui; drawInside(); }
  } else {
    const nq = q.toLowerCase();
    for (const f of S.inst.floors) { const r = f.rooms.find((x) => x.name.toLowerCase().includes(nq)); if (r) { S.found = r.id; S.floor = f.level; drawInside(); showRoom(r.id); break; } }
  }
});

// ---------- навигација ----------
function setTab(tab) {
  if (tab === "settings") { openSettings(); return; }
  S.tab = tab; document.body.dataset.tab = tab;
  $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  if (tab === "map") showStage(S.inst?.model === "campus" && !S.country ? "campus" : "country");
  else if (tab === "inside") showStage("inside");
}
function showStage(v) {
  S.stage = v;
  $("#country").hidden = v !== "country"; $("#campus").hidden = v !== "campus"; $("#inside").hidden = v !== "inside";
  if (v === "country") { map.invalidateSize(); if (S.live.on && S.live.follow && S.live.last) liveLayer.recenter(S.live.last); }
  if (v === "campus") { drawCampus(); requestAnimationFrame(() => { const r = csvg.getBoundingClientRect(); if (!r.width) return; lastAsp = r.width / r.height; if (S.plan?.croute) frameRoute(); else if (!S.cfit) cfit(); S.cfit = true; }); }
  if (v === "inside") { drawInside(); $("#inside").scrollTop = 0; }
  if (desktop() && S.tab === "home") $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === "home"));
}
$$(".tabs button").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));

// На компјутер: „Почетна“ го прикажува само менито, а „Мапа“ и „Внатре“ ја прикажуваат
// мапата со мени лево што се крие и се отвора со стрелката.
S.sideClosed = store.get("sideClosed", false);
function setSide(closed) {
  S.sideClosed = closed; store.set("sideClosed", closed);
  document.body.classList.toggle("side-closed", closed);
  const b = $("#sideTgl"), l = closed ? t().sideShow : t().sideHide;
  b.setAttribute("aria-expanded", String(!closed)); b.setAttribute("aria-label", l); b.title = l;
  b.querySelector("use").setAttribute("href", closed ? "#i-chev" : "#i-back");
  if (S.tab !== "home" && S.stage) showStage(S.stage); // мапата ја зема новата ширина
}
$("#sideTgl").addEventListener("click", () => setSide(!S.sideClosed));
// Логото води назад до почетната веб-страница (../). Пред да се замине, гласот се стопира.
$("#brand").addEventListener("click", () => { stopReading(); if (S.live.on) tracker.stop(); });

// =====================================================================
// ГЛАС: говор во текст и текст во говор
// =====================================================================
const LANGTAG = { mk: "mk-MK", sq: "sq-AL", en: "en-US" };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const SY = "speechSynthesis" in window ? window.speechSynthesis : null;
// =====================================================================
// AI: Whisper (говор во текст), OmniVoice (текст во говор), Qwen (асистент)
// Сите повици одат преку посредниот сервер (js/config.js → aiProxy), кој го чува клучот.
// =====================================================================
const AI = {
  proxy: String(CFG.aiProxy || "").replace(/\/+$/, ""),
  key: String(store.get("aikey", "") || CFG.aiKey || "").trim(),
  base: String(CFG.aiBase || "https://litellm.vezilka.ai/v1").replace(/\/+$/, ""),
  m: { chat: "qwen4-7", stt: "whisper", tts: "omnivoice", voice: "", ...(CFG.aiModels || {}) },
  hist: [], ttsOk: null, ttsFails: 0, sttFails: 0, sttOff: false, audio: new Map(), facts: {},
};
AI.on = !!(AI.proxy || AI.key);
// Ист облик на барање за двата начина: преку посредниот сервер или директно до LiteLLM со клуч.
function aiRequest(path, body) {
  if (AI.proxy) {
    const form = body instanceof FormData;
    return [AI.proxy + path, { body: form ? body : JSON.stringify(body), headers: form ? {} : { "Content-Type": "application/json" } }];
  }
  const auth = { Authorization: `Bearer ${AI.key}` };
  if (path === "/chat") {
    const p = { model: AI.m.chat, messages: body.messages, temperature: body.temperature ?? 0.3, max_tokens: body.max_tokens || 400, chat_template_kwargs: { enable_thinking: false } };
    if (body.json) p.response_format = { type: "json_object" };
    return [AI.base + "/chat/completions", { body: JSON.stringify(p), headers: { ...auth, "Content-Type": "application/json" } }];
  }
  if (path === "/stt") {
    const fd = new FormData();
    fd.append("model", AI.m.stt); fd.append("file", body.get("file")); fd.append("response_format", "json");
    if (body.get("language")) fd.append("language", body.get("language"));
    return [AI.base + "/audio/transcriptions", { body: fd, headers: auth }];
  }
  return [AI.base + "/audio/speech", { body: JSON.stringify({ model: AI.m.tts, input: body.input, voice: AI.m.voice ?? "", response_format: "wav" }), headers: { ...auth, "Content-Type": "application/json" } }];
}
async function aiPost(path, body, { timeout = 20000, raw = false } = {}) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), timeout);
  try {
    let res;
    // 429 = премногу барања одеднаш: почекај малку и пробај пак (до 3 пати)
    for (let i = 0; ; i++) {
      const [url, init] = aiRequest(path, body);
      res = await fetch(url, { method: "POST", ...init, signal: ctl.signal });
      if (res.status !== 429 || i >= 3) break;
      const wait = Math.min(4000, (Number(res.headers.get("Retry-After")) || 0) * 1000 || 700 * 2 ** i);
      await new Promise((r) => setTimeout(r, wait));
    }
    if (!res.ok) { let m = `HTTP ${res.status}`; try { m = (await res.json()).error?.message || m; } catch {} throw new Error(m); }
    return raw ? res : res.json();
  } finally { clearTimeout(tm); }
}
const LANGNAME = { mk: "македонски", sq: "албански (shqip)", en: "англиски (English)" };
const aiServices = (inst) => (inst.model === "campus" ? KC_SERVICES : inst.services);
// Податоците за местото во краток текст, за асистентот да одговара само од нив.
function aiFacts(inst) {
  if (AI.facts[inst.id]) return AI.facts[inst.id];
  let out;
  if (inst.model === "campus") {
    const cost = (st) => (st.cost ? `, цена ${st.cost}` : ", цена: нема податок");
    out = KC_SERVICES.map((s, i) => `s${i}: ${s.name}\n` + s.steps.map((st) => {
      if (st.outside) return `  - ${st.task}: надвор од болницата (${st.outside})`;
      if (st.ctr === "@prev") return `  - ${st.task}: на истото место${cost(st)}`;
      const x = CTR[st.ctr];
      if (st.by) return `  - ${st.task}: шалтерот зависи од специјалистот или одделот (апликацијата го покажува во чекорите)${cost(st)}${st.docs?.length ? `, носете: ${st.docs.join(", ")}` : ""}`;
      return `  - ${st.task}${x ? `: ${x.c.name}, зграда ${x.b.number} (${x.b.short}), ${flMk(x.f.level)}, соба ${x.u.room}, ${describeHours(x.c.hours)}` : ""}${cost(st)}${st.docs?.length ? `, носете: ${st.docs.join(", ")}` : ""}`;
    }).join("\n")).join("\n");
  } else {
    const idx = roomIndex(inst);
    out = inst.services.map((s, i) => `s${i}: ${s.name}\n` + s.steps.map((st) => {
      const r = idx[st.rooms[0]];
      return `  - ${st.task}${r ? `: ${r[0].name}, ${flMk(r[1])}, ${describeHours(r[0].hours)}` : ""}${st.cost ? `, цена ${st.cost}` : ", цена: нема податок"}${st.documents?.length ? `, носете: ${st.documents.join(", ")}` : ""}`;
    }).join("\n")).join("\n");
  }
  return (AI.facts[inst.id] = out);
}
async function aiRoute(message, lang) {
  const inst = S.inst, p = S.plan && !S.plan.emergency && S.plan.institution_id === inst.id ? S.plan : null;
  const sys = `Ти си EveryStep, љубезен асистент што им помага на луѓето да се снајдат во: ${inst.name.mk}, ${inst.city}.
Податоци за услугите (демо). За секоја услуга: id и име, па чекорите со шалтер, место, работно време, цена и документи:
${aiFacts(inst)}
${p ? `Насоки што корисникот ги гледа сега: ${p.summary} Чекори: ${p.steps.map((s) => `${s.order}. ${s.task} (${s.counter ? s.counter + ", " : ""}${s.roomMk || s.room})`).join("; ")}` : ""}
Одговори САМО со JSON, без друг текст: {"services":[],"query_mk":"","place":null,"emergency":false,"reply":""}
- services: id на услугите што корисникот сака да ги заврши сега (на пр. ["s1"]). Празно [] ако само прашува нешто или прашува за насоките што ги гледа.
- query_mk: клучни зборови на македонски (на пр. кој специјалист: кардиолог, ортопед, невролог).
- place: име на одделение или шалтер ако бара место што не е услуга од списокот, инаку null.
- emergency: true само ако опишува итна здравствена состојба.
- reply: ЗАДОЛЖИТЕЛНО на ${LANGNAME[lang] || LANGNAME.mk}, без оглед на кој јазик пишува корисникот.${GLOSSARY[lang] ? ` Поими: ${GLOSSARY[lang]}.` : ""} Ако избираш услуги, една кратка реченица за тоа што ќе заврши, без број на чекори, бидејќи деталите се прикажуваат во чекорите. Ако одговараш на прашање, најмногу 2 кратки реченици. Користи само податоците погоре; „нема податок“ значи дека не знаеш, па кажи да се провери на шалтерот. Не давај медицински совети.`;
  const d = await aiPost("/chat", { messages: [{ role: "system", content: sys }, ...AI.hist.slice(-6), { role: "user", content: message }], json: true, max_tokens: 350, temperature: 0.2 }, { timeout: 15000 });
  const txt = d.choices?.[0]?.message?.content || "";
  const j = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
  AI.hist.push({ role: "user", content: message }, { role: "assistant", content: String(j.reply || "") });
  return j;
}
// Барање преку асистентот; ако нешто не успее, се користи локалниот планер.
async function aiPlan(message, voice) {
  const lang = S.lang, inst = S.inst;
  let data = null;
  try {
    const r = await aiRoute(message, lang);
    const reply = String(r.reply || "").trim().slice(0, 500);
    const list = aiServices(inst);
    const svcs = (Array.isArray(r.services) ? r.services : []).map((id) => list[Number(String(id).replace(/\D/g, ""))]).filter(Boolean);
    if (r.emergency === true) {
      const er = inst.emergency ? inst : nearestEmergency(S.me);
      data = { plan: emergencyCampus(er, lang, S.me, message), source: "safety" };
    } else if (svcs.length) {
      data = planOffline([message, r.query_mk || "", ...svcs.map((s) => (s.kw || s.keywords || [])[0] || "")].join(" "), inst, S.me, S.prefs);
    } else if (r.place && inst.model === "campus" && searchCampus(String(r.place))) {
      const hit = searchCampus(String(r.place));
      data = { plan: planToCampus(inst, { b: hit.b, level: hit.level, ui: hit.ui, ctr: hit.ctr }, S.me, `Оди до: ${hit.label}`), source: "local" };
    } else if (S.plan && !S.plan.emergency && S.plan.institution_id === inst.id) {
      data = { plan: { ...S.plan }, source: S.source, keep: true };
    } else {
      data = planOffline(message, inst, S.me, S.prefs);
      if (reply) data.plan.clarifying_questions = [];
    }
    if (reply) { data.plan.ai = reply; data.plan.aiLang = lang; }
  } catch (err) {
    console.warn("AI:", err);
    data = planOffline(message, inst, S.me, S.prefs);
  }
  return data;
}
// Превод на насоките на избраниот јазик (податоците се на македонски). Преводите се паметат на уредот.
const LANG_EN = { sq: "Albanian (shqip)", en: "English" };
const GLOSSARY = {
  en: "приземје = ground floor; подрум = basement; 1. кат = 1st floor; шалтер = counter; зграда = building; соба = room; е-упат = e-referral; матичен лекар = family doctor; лична карта = ID card; партиципација = co-payment",
  sq: "приземје = përdhesë; подрум = bodrum; 1. кат = kati 1; шалтер = sportel; зграда = ndërtesa; соба = dhoma; е-упат = udhëzim elektronik; матичен лекар = mjeku amë; лична карта = letërnjoftim; партиципација = participim",
};
const TR_STEP = ["task", "counter", "room", "roomMk", "status", "walk", "cost", "where_to_pay", "processing_time", "plan_b"];
async function translatePlan(plan, lang) {
  if (!plan || lang === "mk" || !AI.on) return plan;
  const p = structuredClone(plan);
  const cache = AI.tr?.[lang] || ((AI.tr = AI.tr || {})[lang] = store.get("tr:" + lang, {}));
  const slots = [];
  const add = (o, k) => { if (o && typeof o[k] === "string" && /[\u0400-\u04FF]/.test(o[k])) slots.push([o, k]); };
  add(p, "summary"); add(p, "ai");
  ["clarifying_questions", "pre_visit_checklist", "warnings"].forEach((k) => (p[k] || []).forEach((_, i) => add(p[k], i)));
  if (p.route_to_institution) ["entrance", "instructions"].forEach((k) => add(p.route_to_institution, k));
  const LOCAL = ["counter", "room", "roomMk", "status", "walk"];
  (p.steps || []).forEach((st) => { TR_STEP.filter((k) => !st.loc || !LOCAL.includes(k)).forEach((k) => add(st, k)); (st.documents_needed || []).forEach((_, i) => add(st.documents_needed, i)); });
  const todo = [...new Set(slots.map(([o, k]) => o[k]).filter((v) => !(v in cache)))];
  const chunks = [];
  // групи до ~1200 знаци, за одговорот да собере во ограничувањето на токени
  let cur = [], len = 0;
  for (const x of todo) { if (cur.length && (len + x.length > 1200 || cur.length >= 20)) { chunks.push(cur); cur = []; len = 0; } cur.push(x); len += x.length; }
  if (cur.length) chunks.push(cur);
  let failed = false;
  for (const ch of chunks) await (async () => {
    try {
      const d = await aiPost("/chat", { json: true, max_tokens: 700, temperature: 0, messages: [
        { role: "system", content: `You translate hospital and public-office directions from Macedonian to ${LANG_EN[lang]}. Translate every string in the user's JSON array. Keep numbers, times, room numbers, counter numbers and prices as they are; write "MKD" for "ден.". Use short, plain words. Use these terms: ${GLOSSARY[lang]}. Answer ONLY with JSON: {"t":[...]} with exactly ${ch.length} strings in the same order.` },
        { role: "user", content: JSON.stringify(ch) }] }, { timeout: 30000 });
      const txt = d.choices?.[0]?.message?.content || "";
      const j = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
      if (!Array.isArray(j.t) || j.t.length !== ch.length) throw new Error("bad translation");
      ch.forEach((src, i) => { if (typeof j.t[i] === "string" && j.t[i].trim()) cache[src] = j.t[i].trim(); });
    } catch (e) { failed = true; console.warn("Превод:", e); }
  })();
  const keys = Object.keys(cache);
  if (keys.length > 800) keys.slice(0, keys.length - 800).forEach((k) => delete cache[k]);
  store.set("tr:" + lang, cache);
  slots.forEach(([o, k]) => { if (cache[o[k]]) o[k] = cache[o[k]]; });
  if (failed && slots.some(([o, k]) => /[\u0400-\u04FF]/.test(o[k]))) p.warnings = [T[lang].notTranslated, ...(p.warnings || [])];
  else p.translated = lang;
  return p;
}
// OmniVoice: звук за еден текст (со кеш, за следниот чекор да е спремен)
function aiAudio(text) {
  if (!AI.audio.has(text)) {
    const pr = aiPost("/tts", { input: text }, { timeout: 25000, raw: true }).then((r) => r.blob()).then((b) => { if (!b.size) throw new Error("empty"); return URL.createObjectURL(b); });
    pr.catch(() => AI.audio.delete(text));
    AI.audio.set(text, pr);
  }
  return AI.audio.get(text);
}
// Whisper: снимање со MediaRecorder; застанува сам по 1,5 с тишина.
async function listenAI() {
  V.engine = "ai";
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch (e) {
    if (V.mode !== "listening") return;
    if (e?.name === "NotAllowedError" || e?.name === "SecurityError") { V.denied = true; voError(t().micDenied); } else voError(t().micNone);
    return;
  }
  if (V.mode !== "listening") { stream.getTracks().forEach((x) => x.stop()); return; }
  const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((m) => window.MediaRecorder.isTypeSupported?.(m)) || "";
  let rec;
  try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : {}); } catch { stream.getTracks().forEach((x) => x.stop()); AI.sttOff = true; listen(); return; }
  const chunks = [];
  let heard = false, ac = null, an = null;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); an = ac.createAnalyser(); an.fftSize = 1024; ac.createMediaStreamSource(stream).connect(an); } catch { ac = null; }
  const buf = an ? new Uint8Array(an.fftSize) : null, t0 = performance.now();
  let quiet = t0;
  const loop = () => {
    if (rec.state !== "recording") return;
    const now = performance.now();
    if (an) {
      an.getByteTimeDomainData(buf);
      let sum = 0; for (const v of buf) { const x = (v - 128) / 128; sum += x * x; }
      const rms = Math.sqrt(sum / buf.length);
      vo.style.setProperty("--lvl", Math.min(1, rms * 10).toFixed(2));
      if (rms > 0.035) { heard = true; quiet = now; }
      if ((heard && now - quiet > 1500) || (!heard && now - t0 > 8000)) { stopListening(); return; }
    } else heard = true;
    if (now - t0 > 20000) { stopListening(); return; }
    V.raf = requestAnimationFrame(loop);
  };
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = async () => {
    cancelAnimationFrame(V.raf); vo.style.removeProperty("--lvl");
    stream.getTracks().forEach((x) => x.stop()); ac?.close().catch(() => {});
    if (V.mode !== "listening") return;
    if (!heard || !chunks.length) { voError(t().micNothing); return; }
    voSet("listening", t().recognizing, [["cancel", t().cancel]]);
    $("#voText").textContent = "";
    const blob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" });
    const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("ogg") ? "ogg" : "webm";
    const fd = new FormData(); fd.append("file", blob, `speech.${ext}`); fd.append("language", S.lang);
    try {
      const d = await aiPost("/stt", fd, { timeout: 30000 });
      if (V.mode !== "listening") return;
      AI.sttFails = 0; V.text = String(d.text || "").trim(); V.partial = "";
      finishListening();
    } catch (err) {
      console.warn("STT:", err);
      if (V.mode !== "listening") return;
      if (++AI.sttFails >= 2) AI.sttOff = true;
      voError(t().aiSttFail);
    }
  };
  V.rec = rec;
  rec.start(250);
  $("#voText").textContent = t().speakNow;
  V.raf = requestAnimationFrame(loop);
}

let DICT = null, TTSC = null;
const V = { mode: "idle", text: "", partial: "", rec: null, err: null, denied: false, bound: false, timer: null, silence: null };

const vo = $("#vo");
function voSet(mode, title, actions) {
  V.mode = mode;
  vo.hidden = mode === "idle";
  vo.className = `vo ${mode}`;
  $("#voT").textContent = title || "";
  $("#voActs").innerHTML = (actions || []).map(([id, label, red]) => `<button class="btn${red ? " red" : ""}" data-v="${id}">${esc(label)}</button>`).join("");
}
const showVoText = () => { $("#voText").innerHTML = `${esc(V.text)} <i>${esc(V.partial)}</i>`; };
function voError(msg) { clearTimeout(V.timer); $("#voText").textContent = msg; voSet("err", "", [["close", t().done, true]]); $("#voText").textContent = msg; }
function closeVo() { clearTimeout(V.timer); clearTimeout(V.silence); voSet("idle"); }

function listen() {
  stopReading();
  if (V.denied) { toast(t().micDenied); return; }
  V.text = ""; V.partial = ""; V.err = null;
  $("#voText").textContent = "";
  voSet("listening", t().listening, [["stop", t().done, true], ["cancel", t().cancel]]);
  if (DICT) {
    V.engine = "dict";
    if (!V.bound) {
      V.bound = true;
      DICT.onPartial(({ text }) => { if (V.mode !== "listening") return; V.partial = text; showVoText(); });
      DICT.onFinal(({ text }) => { if (V.mode !== "listening") return; V.text = (V.text + " " + text).trim(); V.partial = ""; showVoText(); if (S.prefs.hands_free) { clearTimeout(V.silence); V.silence = setTimeout(() => stopListening(), 1600); } });
      DICT.onState(({ state }) => { if (state === "idle" && V.mode === "listening") finishListening(); });
    }
    DICT.start().catch((e) => {
      const c = String(e?.code || e?.message || e);
      if (c.includes("not_granted")) { V.denied = true; voError(t().micDenied); }
      else if (c.includes("dismissed")) closeVo();
      else voError(t().micNone);
    });
    return;
  }
  if (AI.on && !AI.sttOff && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) { listenAI(); return; }
  if (SR) {
    V.engine = "sr";
    const r = new SR();
    r.lang = LANGTAG[S.lang]; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = (e) => { let fin = "", part = ""; for (const res of e.results) { if (res.isFinal) fin += res[0].transcript; else part += res[0].transcript; } V.text = fin.trim(); V.partial = part; showVoText(); };
    r.onerror = (e) => { V.err = e.error; };
    r.onend = () => {
      if (V.mode !== "listening") return;
      if (V.err === "not-allowed" || V.err === "service-not-allowed") { V.denied = true; voError(t().micDenied); }
      else if (V.err && V.err !== "no-speech" && V.err !== "aborted") voError(t().micNone);
      else finishListening();
    };
    V.rec = r;
    try { r.start(); } catch { voError(t().micNone); }
    return;
  }
  voError(t().micNone);
}
function stopListening() {
  if (V.mode !== "listening") return;
  if (V.engine === "dict" && DICT) DICT.stop().then(() => { if (V.mode === "listening") finishListening(); }).catch(() => finishListening());
  else if (V.engine === "ai") { if (V.rec?.state === "recording") V.rec.stop(); }
  else if (V.rec) { try { V.rec.stop(); } catch { finishListening(); } }
  else finishListening();
}
function finishListening() {
  clearTimeout(V.silence);
  const txt = `${V.text} ${V.partial}`.trim();
  if (!txt) { voError(t().micNothing); return; }
  V.final = txt;
  $("#voText").textContent = `„${txt}“`;
  voSet("confirm", t().heard, [["do", t().doIt, true], ["again", t().again], ["cancel", t().cancel]]);
  if (S.prefs.hands_free) {
    let n = 3;
    const tick = () => { if (V.mode !== "confirm") return; if (n === 0) { execVoice(V.final); return; } $("#voT").textContent = `${t().heard} ${t().auto(n)}`; n--; V.timer = setTimeout(tick, 1000); };
    tick();
  }
}
$("#voActs").addEventListener("click", (e) => {
  const b = e.target.closest("[data-v]"); if (!b) return;
  const v = b.dataset.v;
  if (v === "stop") stopListening();
  else if (v === "cancel") { if (V.mode === "listening") { V.mode = "cancel"; if (V.engine === "dict") DICT?.stop().catch(() => {}); else if (V.engine === "ai") { try { if (V.rec?.state === "recording") V.rec.stop(); } catch {} } else try { V.rec?.abort(); } catch {} } closeVo(); }
  else if (v === "do") execVoice(V.final);
  else if (v === "again") { clearTimeout(V.timer); listen(); }
  else closeVo();
});
vo.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#voActs [data-v=cancel], #voActs [data-v=close]")?.click(); });
$("#mic").addEventListener("click", listen);

// гласовни команди (кратки реченици); сè друго е барање за насоки
const CMDS = [
  [/^(стоп|доста|тишина|прекини|stop|ndal|mjaft)\b/, "stop"], [/(следен|следниот|понатаму|^next|tjetri)/, "next"], [/(претходн|previous|^back$|i mëparshmi)/, "prev"],
  [/(прочитај|повтори|^read|lexo|përsërit)/, "read"], [/^(мапа|мапата|покажи (ја )?мапата|покажи пат|map|show (the )?map|harta)/, "map"], [/^(внатре|inside|brenda)/, "inside"],
  [/^(почетна|home|kreu)/, "home"], [/^(поставки|settings|cilësime)/, "settings"],
];
function command(txt) {
  const s = txt.toLowerCase().replace(/[.!?,„“"]/g, "").trim();
  const open = s.match(/^(отвори|оди во|избери|смени на|open|go to|hap|zgjidh)\s+(.+)/);
  if (open) { const q = norm(open[2]); const p = PLACES.find((x) => [x.name.mk, x.name.sq, x.name.en, x.city].some((n) => norm(n).includes(q) || q.includes(norm(x.city || "-")))); if (p) { selectPlace(p.id); toast(nameOf(p)); return true; } }
  if (s.split(/\s+/).length > 4) return false;
  const hit = CMDS.find(([re]) => re.test(s));
  if (!hit) return false;
  const c = hit[1];
  if (c === "stop") stopReading();
  else if (c === "next") stepRead(1);
  else if (c === "prev") stepRead(-1);
  else if (c === "read") readPlan(0);
  else if (c === "map") { S.country = false; setTab("map"); }
  else setTab(c);
  return true;
}
function execVoice(txt) {
  closeVo();
  if (!txt || command(txt)) return;
  $("#msg").value = txt;
  setTab("home");
  runPlan(txt, { voice: true });
}

// ---------- текст во говор ----------
// За македонски само гласови што читаат кирилица слично (српски, бугарски). Руски НЕ: звучи туѓо и ги чита погрешно ќ, ѓ, ј, ѕ, љ, њ.
const FALLBACK = { mk: ["sr", "bg"], sq: ["it", "en"], en: [] };
const CLAUDE_VOICES = ["buttery", "airy", "glassy", "rounded"];
const browserVoices = () => (SY ? SY.getVoices() : []);
// Избор на глас за даден јазик: { kind: browser|claude, voice|name, note }
function pickVoice(lang) {
  const L_ = T[S.lang], pref = S.prefs.voice, list = browserVoices();
  if (AI.on && AI.ttsOk !== false && (pref === "auto" || pref === "ai")) return { kind: "ai", note: L_.vAi };
  if (pref.startsWith("c:") && TTSC) return { kind: "claude", name: pref.slice(2), note: L_.vClaude };
  if (pref.startsWith("b:")) { const v = list.find((x) => x.voiceURI === pref.slice(2)); if (v) return { kind: "browser", voice: v, note: v.lang.toLowerCase().startsWith(lang) ? L_.vMk : L_.vFb(`${v.name} (${v.lang})`) }; }
  const exact = list.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (exact) return { kind: "browser", voice: exact, note: lang === "mk" ? L_.vMk : "" };
  if (TTSC) return { kind: "claude", name: null, note: lang === "mk" ? L_.vClaude : "" };
  for (const fb of FALLBACK[lang] || []) { const v = list.find((x) => x.lang.toLowerCase().startsWith(fb)); if (v) return { kind: "browser", voice: v, note: L_.vFb(`${v.name} (${v.lang})`) }; }
  // Македонскиот текст е на кирилица: подобро порака отколку туѓ глас (англиски, руски…).
  if (list[0] && lang !== "mk") return { kind: "browser", voice: list[0], note: L_.vFb(`${list[0].name} (${list[0].lang})`) };
  return null;
}
const R = { lines: [], i: -1, playing: false, tok: 0 };
// Еден неуспех на AI гласот не го исклучува: се пробува пак, а по 2 неуспеси по ред се користи гласот на уредот.
function aiTtsFail(text, lang, done) {
  AI.audio.delete(text);
  if (++AI.ttsFails >= 2) AI.ttsOk = false;
  speakOne(text, lang, done);
}
function speakOne(text, lang, done) {
  const v = pickVoice(lang), tok = R.tok;
  if (!v) { toast(t().vNone); stopReading(); return; }
  if (v.kind === "ai") {
    aiAudio(text).then((url) => {
      if (tok !== R.tok) return;
      const a = R.el || (R.el = new Audio());
      a.src = url; a.playbackRate = S.prefs.rate;
      AI.ttsOk = true; AI.ttsFails = 0;
      a.onended = () => { if (tok === R.tok) done(); };
      a.onerror = () => { if (tok === R.tok) aiTtsFail(text, lang, done); };
      a.play().catch(() => { if (tok === R.tok) aiTtsFail(text, lang, done); });
    }).catch(() => { if (tok === R.tok) aiTtsFail(text, lang, done); });
    return;
  }
  if (v.kind === "claude") {
    TTSC.speak(text, { ...(v.name ? { voice: v.name } : {}), rate: S.prefs.rate, language: lang }).then(() => { if (tok === R.tok) done(); }).catch((e) => { if (tok !== R.tok) return; if (e?.code === "not_granted") { TTSC = null; } stopReading(); });
  } else {
    SY.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v.voice; u.lang = v.voice.lang; u.rate = S.prefs.rate;
    u.onend = () => { if (tok === R.tok) done(); };
    u.onerror = () => { if (tok === R.tok) stopReading(); };
    SY.speak(u);
  }
}
function planLines() {
  const p = S.plan; if (!p) return [];
  const rl = p.translated || "mk", W = T[rl];
  const lines = p.ai && !p.emergency ? [{ text: p.ai, step: -1, lang: p.aiLang || "mk" }] : [{ text: p.summary, step: -1, lang: rl }];
  p.steps.forEach((s, i) => {
    const x = stepPlace(s, rl), task = s.go && s.loc ? `${W.dirHere}: ${placeLabel(s.loc, rl)}` : s.task;
    let line = `${W.rStep} ${s.order}. ${task}. ${x.counter ? x.counter + ", " : ""}${s.loc ? x.room.replace(/ · /g, ", ") : s.roomMk || s.room}.`;
    if (x.status) line += ` ${x.status}.`;
    if (s.documents_needed.length) line += ` ${W.rBring}: ${s.documents_needed.join(", ")}.`;
    lines.push({ text: line, step: i, lang: rl });
  });
  if (p.emergency) lines.push({ text: T[rl].rCall, step: -1, lang: rl });
  return lines;
}
function readPlan(from = 0) {
  if (!S.plan) { toast(t().noVoiceYet); return; }
  R.lines = planLines(); R.playing = true; R.tok++;
  readLine(Math.max(0, Math.min(from, R.lines.length - 1)));
}
function readLine(i) {
  if (i >= R.lines.length || i < 0) { stopReading(); return; }
  R.i = i; syncReadbar();
  const ln = R.lines[i];
  $$(".step").forEach((el) => el.classList.toggle("now", Number(el.dataset.i) === ln.step));
  if (ln.step >= 0) document.querySelector(`.step[data-i="${ln.step}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  speakOne(ln.text, ln.lang || "mk", () => { if (R.playing) readLine(i + 1); });
  const nx = R.lines[i + 1];
  if (nx && pickVoice(nx.lang || "mk")?.kind === "ai") aiAudio(nx.text).catch(() => {});
}
function stepRead(d) {
  if (!S.plan) return;
  if (!R.lines.length) R.lines = planLines();
  R.playing = true; R.tok++;
  readLine(Math.max(0, Math.min((R.i < 0 ? 0 : R.i) + d, R.lines.length - 1)));
}
function stopReading() {
  R.playing = false; R.tok++;
  try { SY?.cancel(); } catch {}
  try { R.el?.pause(); } catch {}
  try { TTSC?.stop()?.catch?.(() => {}); } catch {}
  $$(".step.now").forEach((el) => el.classList.remove("now"));
  syncReadbar();
}
function syncReadbar() {
  const bar = $("#readbar"); if (!bar) return;
  const avail = !!(TTSC || (AI.on && AI.ttsOk !== false) || (SY && browserVoices().length));
  bar.hidden = !avail;
  const b = $("#rPlay");
  if (b) { b.classList.toggle("on", R.playing); b.innerHTML = R.playing ? `${ico("stop")}<span>${esc(t().stop)}</span>` : `${ico("play")}<span>${esc(t().listen)}</span>`; }
}

// ---------- поставки ----------
function fillVoices() {
  const L_ = t(), list = browserVoices(), rel = ["mk", "sr", "bg", "hr", "bs", "sl", "ru", "sq", "en"];
  const opts = [`<option value="auto">${esc(L_.autoV)}</option>`];
  if (AI.on && AI.ttsOk !== false) opts.push(`<option value="ai">${esc(L_.aiVoice)}</option>`);
  if (TTSC) opts.push(...CLAUDE_VOICES.map((v) => `<option value="c:${v}">Claude · ${v}</option>`));
  list.filter((v) => rel.some((r) => v.lang.toLowerCase().startsWith(r))).sort((a, b) => rel.findIndex((r) => a.lang.toLowerCase().startsWith(r)) - rel.findIndex((r) => b.lang.toLowerCase().startsWith(r))).forEach((v) => opts.push(`<option value="b:${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`));
  $("#vSel").innerHTML = opts.join("");
  $("#vSel").value = S.prefs.voice;
  if ($("#vSel").value !== S.prefs.voice) $("#vSel").value = "auto";
  const v = pickVoice("mk");
  $("#vNote").textContent = v ? v.note : L_.vNone;
  syncReadbar();
}
function openSettings() {
  $("#lang").value = S.lang; $("#vOut").checked = S.prefs.voice_out; $("#hands").checked = S.prefs.hands_free; $("#vRate").value = S.prefs.rate;
  $("#large").checked = S.prefs.large_text; $("#stepFree").checked = S.prefs.step_free;
  const k = store.get("aikey", "");
  $("#aiKey").value = k; $("#aiKeyDel").hidden = !k; $("#aiKeySave").disabled = false;
  $("#aiKeyNote").textContent = AI.proxy ? t().aiKeyProxy : t().aiKeyNote;
  fillVoices(); $("#setDlg").showModal();
}
const savePrefs = () => store.set("prefs", S.prefs);
$("#vOut").addEventListener("change", (e) => { S.prefs.voice_out = e.target.checked; savePrefs(); });
$("#hands").addEventListener("change", (e) => { S.prefs.hands_free = e.target.checked; savePrefs(); });
$("#vRate").addEventListener("input", (e) => { S.prefs.rate = Number(e.target.value); savePrefs(); });
$("#vSel").addEventListener("change", (e) => { S.prefs.voice = e.target.value; savePrefs(); const v = pickVoice("mk"); $("#vNote").textContent = v ? v.note : t().vNone; });
$("#vTest").addEventListener("click", () => { R.tok++; R.playing = false; speakOne(t().testText, S.lang, () => {}); });
$("#aiKeySave").addEventListener("click", async () => {
  const k = $("#aiKey").value.trim(), b = $("#aiKeySave");
  if (!k) { $("#aiKey").focus(); return; }
  b.disabled = true;
  try {
    const r = await fetch(AI.base + "/models", { headers: { Authorization: `Bearer ${k}` } });
    if (!r.ok) throw new Error(r.status);
    store.set("aikey", k); toast(t().aiKeyOk); setTimeout(() => location.reload(), 900);
  } catch { $("#aiKeyNote").textContent = t().aiKeyBad; b.disabled = false; }
});
$("#aiKeyDel").addEventListener("click", () => { store.set("aikey", ""); toast(t().aiKeyGone); setTimeout(() => location.reload(), 900); });
$("#large").addEventListener("change", (e) => { S.prefs.large_text = e.target.checked; savePrefs(); applyPrefs(); });
$("#stepFree").addEventListener("change", (e) => { S.prefs.step_free = e.target.checked; savePrefs(); if (S.plan && S.inst?.model === "bldg") { buildRoute(); renderPlan(); } if (S.stage === "inside") drawInside(); });
$("#lang").addEventListener("change", (e) => { S.lang = e.target.value; store.set("lang", S.lang); applyLang(); fillVoices(); relangPlan(); });
$("#setDlg").addEventListener("close", () => { if (S.tab === "settings") setTab("home"); });
function applyPrefs() { document.documentElement.classList.toggle("large", S.prefs.large_text); }
function applyLang() {
  document.documentElement.lang = S.lang;
  $$("[data-i18n]").forEach((el) => { const v = t()[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
  $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t()[el.dataset.i18nPh]; });
  $("#mic").setAttribute("aria-label", t().mic); $("#mic").title = t().mic;
  if (S.place) $("#placeName").textContent = nameOf(S.place);
  renderQuick(); renderPlan(); renderRouteBox(); drawMarkers(); drawCampusBase();
  if (S.stage === "inside") drawInside();
  if (S.stage === "campus") drawCampus();
  live.labels();
  setSide(S.sideClosed);
  setSat(S.sat);
}

// ---------- старт ----------
applyPrefs();
drawCampusBase();
S.me = store.get("me", null);
if (S.me) setMe(S.me.lat, S.me.lng, true);
selectPlace(store.get("place", CFG.defaultPlace || "kc-majka-tereza"), { quiet: true });
if (AI.on) Object.values(T).forEach((L_) => { L_.hint = L_.hintAi; });
applyLang();
setTab("home");
showStage(S.inst?.model === "campus" ? "campus" : "country");
if (SY) { SY.onvoiceschanged = () => { if ($("#setDlg").open) fillVoices(); else syncReadbar(); }; }
(async () => {
  try { DICT = (await window.claude?.use?.("dictation")) || null; } catch { DICT = null; }
  try { TTSC = (await window.claude?.use?.("tts")) || null; } catch { TTSC = null; }
  syncReadbar();
  if (AI.on) {
    const probe = "Добредојдовте во EveryStep.";
    try { await aiAudio(probe).catch(() => aiAudio(probe)); AI.ttsOk = true; AI.ttsFails = 0; } catch (e) { AI.ttsOk = false; console.info("AI глас (OmniVoice) не е достапен, се користи гласот на уредот.", e?.message || e); }
    syncReadbar(); if ($("#setDlg").open) fillVoices();
  }
})();
}
