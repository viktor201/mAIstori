// Почетна страница на EveryStep. Не ја менува апликацијата (patokaz-site/):
// изборот на јазик се запишува во истиот клуч што апликацијата го чита ("patokaz:lang"),
// па „Започни“ ја отвора апликацијата веднаш на избраниот јазик.
(function () {
  "use strict";

  const T = {
    mk: {
      title: "EveryStep — најди го патот, од влезот до твојата дестинација",
      skip: "Прескокни до содржината", navHow: "Како работи", navWhy: "Предности", navVoice: "Глас",
      start: "Започни", startApp: "Отвори ја апликацијата",
      eyebrow: "Болници и институции во Македонија",
      heroTitle: "Најди го патот — од влезот до твојата дестинација.",
      heroLead: "Кажи или напиши што ти треба. Секој чекор ти покажува каде да одиш, на кој кат, која просторија и што да поднесеш.",
      heroNote: "Без регистрација · македонски, албански, англиски",
      hv1: "Шалтер за прием", hv1s: "Приземје · ~5 мин", hv2: "Лабораторија", hv2s: "Кат 1 · со лифт",
      howTitle: "Како работи",
      how1t: "Избери место", how1: "Најди ја институцијата или зградата на мапата.",
      how2t: "Кажи што ти треба", how2: "Напиши или изговори го со свои зборови.",
      how3t: "Следи ги чекорите", how3: "Добиваш пат до зградата, катот и шалтерот.",
      whyTitle: "Зошто EveryStep",
      why1t: "Од влезот до шалтерот", why1: "Патот го гледаш и внатре во зградата, кат по кат.",
      why2t: "Пристапно за сите", why2: "Достапно и за луѓе со попреченост и во количка: те води по рута без скали, до влезовите и лифтовите. Можеш и да зборуваш со асистентот наместо да пишуваш.",
      why3t: "Итно пред сè", why3: "Ако опишеш итна состојба, веднаш ти кажува да повикаш итна помош и те води до ургентниот центар.",
      why4t: "На твој јазик", why4: "Македонски, албански или англиски. Пишувај или зборувај.",
      voiceTitle: "Зборувај наместо да пишуваш",
      voiceLead: "Допри го микрофонот и кажи што ти треба. EveryStep ги чита чекорите на глас, еден по еден.",
      say1: "„Имам упат за кардиолог“", say2: "„Треба да извадам крв“", say3: "„Сакам нова лична карта“",
      heard: "Слушнав",
      demoA: "Чекор 1: Лабораторија, приземје. Понесете упат и здравствена книшка.",
      demoBtn: "Чуј пример", demoStop: "Стоп",
      demoNoTts: "Овој прелистувач не може да чита на глас.",
      demoFallback: (v) => `На овој уред нема македонски глас, па го користиме „${v}“. Во апликацијата има и AI глас.`,
      finalTitle: "Подготвени? Патот почнува тука.",
      footNote: "Податоците се демо. Пред да тргнете, проверете кај институцијата.",
      footAi: "Се користи вештачка интелигенција (AI).",
      aiNote: "EveryStep користи вештачка интелигенција (AI): го разбира твоето прашање, го препознава говорот и ги чита чекорите на глас. AI може да згреши, затоа важните информации провери ги на шалтерот.",
    },
    sq: {
      title: "EveryStep — gjeni rrugën, nga hyrja deri te destinacioni juaj",
      skip: "Kalo te përmbajtja", navHow: "Si funksionon", navWhy: "Përparësitë", navVoice: "Zëri",
      start: "Fillo", startApp: "Hape aplikacionin",
      eyebrow: "Spitale dhe institucione në Maqedoni",
      heroTitle: "Gjeni rrugën — nga hyrja deri te destinacioni juaj.",
      heroLead: "Thoni ose shkruani çfarë ju duhet. Çdo hap ju tregon ku të shkoni, në cilin kat, në cilën dhomë dhe çfarë të dorëzoni.",
      heroNote: "Pa regjistrim · maqedonisht, shqip, anglisht",
      hv1: "Sporteli i pranimit", hv1s: "Përdhesa · ~5 min", hv2: "Laboratori", hv2s: "Kati 1 · me ashensor",
      howTitle: "Si funksionon",
      how1t: "Zgjidhni vendin", how1: "Gjeni institucionin ose ndërtesën në hartë.",
      how2t: "Thoni çfarë ju duhet", how2: "Shkruajeni ose thuajeni me fjalët tuaja.",
      how3t: "Ndiqni hapat", how3: "Merrni rrugën deri te ndërtesa, kati dhe sporteli.",
      whyTitle: "Pse EveryStep",
      why1t: "Nga hyrja deri te sporteli", why1: "Rrugën e shihni edhe brenda ndërtesës, kat pas kati.",
      why2t: "I qasshëm për të gjithë", why2: "I përshtatshëm edhe për personat me aftësi të kufizuara dhe në karrocë: ju çon në rrugë pa shkallë, te hyrjet dhe ashensorët. Mund të flisni edhe me asistentin në vend që të shkruani.",
      why3t: "Urgjenca para së gjithash", why3: "Nëse përshkruani një gjendje urgjente, menjëherë ju thotë të thërrisni ndihmën e shpejtë dhe ju çon te qendra urgjente.",
      why4t: "Në gjuhën tuaj", why4: "Maqedonisht, shqip ose anglisht. Shkruani ose flisni.",
      voiceTitle: "Flisni në vend që të shkruani",
      voiceLead: "Prekni mikrofonin dhe thoni çfarë ju duhet. EveryStep i lexon hapat me zë, një nga një.",
      say1: "„Kam udhëzim për kardiolog“", say2: "„Duhet të jap gjak“", say3: "„Dua letërnjoftim të ri“",
      heard: "Dëgjova",
      demoA: "Hapi 1: Laboratori, përdhesa. Merrni udhëzimin dhe librezën shëndetësore.",
      demoBtn: "Dëgjo shembullin", demoStop: "Ndalo",
      demoNoTts: "Ky shfletues nuk mund të lexojë me zë.",
      demoFallback: (v) => `Në këtë pajisje nuk ka zë shqip, prandaj përdorim „${v}“. Në aplikacion ka edhe zë AI.`,
      finalTitle: "Gati? Rruga fillon këtu.",
      footNote: "Të dhënat janë demo. Para se të niseni, verifikoni te institucioni.",
      footAi: "Përdoret inteligjencë artificiale (AI).",
      aiNote: "EveryStep përdor inteligjencë artificiale (AI): e kupton pyetjen tuaj, e njeh të folurën dhe i lexon hapat me zë. AI mund të gabojë, prandaj informacionet e rëndësishme verifikojini te sporteli.",
    },
    en: {
      title: "EveryStep — find your way, from the entrance to your destination",
      skip: "Skip to content", navHow: "How it works", navWhy: "Why EveryStep", navVoice: "Voice",
      start: "Get started", startApp: "Open the app",
      eyebrow: "Hospitals and public offices in North Macedonia",
      heroTitle: "Find your way — from the entrance to your destination.",
      heroLead: "Say or type what you need. Every step shows you where to go, which floor, which room, and what to hand in.",
      heroNote: "No sign-up · Macedonian, Albanian, English",
      hv1: "Reception desk", hv1s: "Ground floor · ~5 min", hv2: "Laboratory", hv2s: "Floor 1 · by lift",
      howTitle: "How it works",
      how1t: "Pick a place", how1: "Find the institution or building on the map.",
      how2t: "Say what you need", how2: "Type it or say it in your own words.",
      how3t: "Follow the steps", how3: "Get the way to the building, the floor and the counter.",
      whyTitle: "Why EveryStep",
      why1t: "From the entrance to the counter", why1: "See the route inside the building too, floor by floor.",
      why2t: "Accessible to everyone", why2: "Made for people with disabilities and wheelchair users too: it guides you on step-free routes to the entrances and lifts. You can also talk to the assistant instead of typing.",
      why3t: "Emergencies first", why3: "Describe an emergency and it tells you right away to call an ambulance and guides you to the emergency center.",
      why4t: "In your language", why4: "Macedonian, Albanian or English. Type or talk.",
      voiceTitle: "Talk instead of typing",
      voiceLead: "Tap the microphone and say what you need. EveryStep reads the steps out loud, one at a time.",
      say1: "“I have a referral to a cardiologist”", say2: "“I need a blood test”", say3: "“I need a new ID card”",
      heard: "I heard",
      demoA: "Step 1: Laboratory, ground floor. Bring your referral and health card.",
      demoBtn: "Hear an example", demoStop: "Stop",
      demoNoTts: "This browser can't read aloud.",
      demoFallback: (v) => `There's no matching voice on this device, so we're using “${v}”. The app also has an AI voice.`,
      finalTitle: "Ready? Your route starts here.",
      footNote: "The data is demo data. Check with the institution before you go.",
      footAi: "Uses artificial intelligence (AI).",
      aiNote: "EveryStep uses artificial intelligence (AI): it understands your question, recognizes speech and reads the steps aloud. AI can make mistakes, so check important information at the counter.",
    },
  };

  // ---- заедничко складиште со апликацијата (ист префикс и JSON формат) ----
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("patokaz:" + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("patokaz:" + k, JSON.stringify(v)); } catch {} },
  };

  let lang = store.get("lang", "mk"); // ист стандард како во апликацијата
  if (!T[lang]) lang = "mk";
  const sel = document.getElementById("lang");

  function applyLang() {
    const tr = T[lang];
    document.documentElement.lang = lang;
    document.title = tr.title;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const v = tr[el.dataset.i18n];
      if (typeof v === "string") el.textContent = v;
    });
    sel.value = lang;
    demoUi();
  }
  sel.addEventListener("change", () => {
    lang = sel.value;
    store.set("lang", lang); // апликацијата ќе се отвори на овој јазик
    stopDemo();
    applyLang();
  });

  // „Започни“: апликацијата се отвора на јазикот што корисникот го гледа тука.
  const appLinks = document.querySelectorAll('a[href^="https://viktor201.github.io/mAIstori/patokaz-site"]');
  // Отворена локално (localhost): копчињата ја отвораат локалната апликација, за да се тестира заедно.
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) appLinks.forEach((a) => (a.href = "patokaz-site/"));
  // „fresh“: апликацијата почнува одново, од „Почетна“, без изборите од претходната посета.
  appLinks.forEach((a) => a.addEventListener("click", () => { store.set("lang", lang); store.set("fresh", true); }));

  // ---- лента: сенка при скролање ----
  const nav = document.querySelector(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---- суптилно појавување на секциите ----
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add("in"));

  // ---- гласовно демо: чита пример-чекор со гласот на прелистувачот ----
  const btn = document.getElementById("demoPlay");
  const note = document.getElementById("demoNote");
  const fig = document.querySelector(".vdemo");
  const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const LOCALE = { mk: "mk-MK", sq: "sq-AL", en: "en-GB" };
  const FALLBACK = { mk: ["bg", "sr", "hr", "bs", "ru"], sq: [], en: [] };
  let playing = false;

  function pickVoice() {
    const all = speechSynthesis.getVoices();
    const by = (code) => all.filter((v) => (v.lang || "").toLowerCase().startsWith(code));
    const best = (l) => l.find((v) => /natural|neural|online/i.test(v.name)) || l[0];
    const exact = by(lang);
    if (exact.length) return { voice: best(exact), fallback: false };
    for (const c of FALLBACK[lang]) { const l = by(c); if (l.length) return { voice: best(l), fallback: true }; }
    return { voice: null, fallback: true };
  }
  function demoUi() {
    const tr = T[lang];
    btn.setAttribute("aria-pressed", String(playing));
    btn.querySelector("span").textContent = playing ? tr.demoStop : tr.demoBtn;
    fig.classList.toggle("playing", playing);
  }
  function stopDemo() {
    if (!playing) return;
    playing = false;
    if (canSpeak) speechSynthesis.cancel();
    demoUi();
  }
  if (!canSpeak) {
    btn.disabled = true;
    note.textContent = T[lang].demoNoTts;
    note.hidden = false;
  } else {
    btn.addEventListener("click", () => {
      if (playing) { stopDemo(); return; }
      const { voice, fallback } = pickVoice();
      const u = new SpeechSynthesisUtterance(T[lang].demoA);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = LOCALE[lang];
      u.onend = u.onerror = () => { playing = false; demoUi(); };
      note.hidden = !fallback || !voice;
      if (fallback && voice) note.textContent = T[lang].demoFallback(`${voice.name}, ${voice.lang}`);
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      playing = true;
      demoUi();
    });
    window.addEventListener("pagehide", stopDemo);
  }

  applyLang();
})();
