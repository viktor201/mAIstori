// Глас: говор во текст (SpeechRecognition) и текст во говор (SpeechSynthesis), Web Speech API.
// Без надворешни библиотеки. Имињата се со префикс „voice“, бидејќи patokaz.html ги спојува сите модули во еден.

const VoiceRec = window.SpeechRecognition || window.webkitSpeechRecognition;

export const voiceSupport = {
  stt: !!VoiceRec,
  tts: typeof window.speechSynthesis !== "undefined" && typeof window.SpeechSynthesisUtterance !== "undefined",
};

const VOICE_LOCALE = { mk: "mk-MK", sq: "sq-AL", en: "en-GB" };
// Резерва за читање ако на уредот нема глас за јазикот: блиски јазици со кирилица за македонски.
const VOICE_TTS_FALLBACK = { mk: ["bg", "sr", "hr", "bs", "sl", "ru", "uk"], sq: [], en: [] };
// Резерва за препознавање ако прелистувачот не го поддржува јазикот.
const VOICE_STT_FALLBACK = { mk: ["bg-BG", "sr-RS"], sq: [], en: ["en-US"] };

let voiceList = [];
const voiceLang = (v) => (v.lang || "").toLowerCase().replace("_", "-");
const voiceBest = (list) => list.find((v) => /natural|neural|online|premium|enhanced/i.test(v.name)) || list.find((v) => v.default) || list[0];

function voiceLoad() {
  voiceList = voiceSupport.tts ? window.speechSynthesis.getVoices() : [];
  return voiceList;
}

// Гласовите се вчитуваат асинхроно (Chrome/Edge): повикај cb кога ќе стигнат.
export function onVoicesChanged(cb) {
  if (!voiceSupport.tts) return;
  voiceLoad();
  window.speechSynthesis.addEventListener("voiceschanged", () => { voiceLoad(); cb(); });
}

// Гласови за изборникот: точниот јазик, па блиските јазици.
export function voicesFor(lang) {
  const all = voiceList.length ? voiceList : voiceLoad();
  const exact = all.filter((v) => voiceLang(v).startsWith(lang));
  const fallback = (VOICE_TTS_FALLBACK[lang] || []).flatMap((code) => all.filter((v) => voiceLang(v).startsWith(code)));
  return { exact, fallback, all };
}

// Кој глас ќе се користи: избраниот, ако го нема — најдобриот за јазикот, ако го нема — резервен јазик.
// kind: "exact" | "chosen" | "fallback" | "none"
export function chooseVoice(lang, name = "") {
  const { exact, fallback, all } = voicesFor(lang);
  if (name) {
    const v = all.find((x) => x.name === name);
    if (v) return { voice: v, kind: voiceLang(v).startsWith(lang) ? "exact" : "chosen" };
  }
  if (exact.length) return { voice: voiceBest(exact), kind: "exact" };
  if (fallback.length) return { voice: voiceBest(fallback), kind: "fallback" };
  return { voice: null, kind: "none" };
}

// Долг текст се дели на реченици: Chrome понекогаш прекинува реченица подолга од ~15 секунди.
function voiceSplit(text) {
  const parts = String(text).replace(/\s+/g, " ").match(/[^.!?;:]+[.!?;:]*/g) || [];
  const out = [];
  for (const p of parts) {
    const s = p.trim();
    if (!s) continue;
    if (s.length <= 220) { out.push(s); continue; }
    let buf = "";
    for (const w of s.split(" ")) {
      if ((buf + " " + w).length > 200) { out.push(buf); buf = w; } else buf = buf ? buf + " " + w : w;
    }
    if (buf) out.push(buf);
  }
  return out;
}

let voiceToken = 0;

// Чита текст на глас. onend се вика само ако читањето заврши само од себе (не при stopSpeaking).
export function speak(text, { lang = "mk", rate = 1, voiceName = "", onend } = {}) {
  if (!voiceSupport.tts || !text) { onend?.(); return false; }
  const synth = window.speechSynthesis;
  synth.cancel();
  const token = ++voiceToken;
  const { voice } = chooseVoice(lang, voiceName);
  const parts = voiceSplit(text);
  let i = 0;
  const next = () => {
    if (token !== voiceToken) return;
    if (i >= parts.length) { onend?.(); return; }
    const u = new SpeechSynthesisUtterance(parts[i++]);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = VOICE_LOCALE[lang] || lang;
    u.rate = rate;
    u.onend = next;
    u.onerror = (e) => { if (e.error !== "interrupted" && e.error !== "canceled") next(); };
    synth.speak(u);
  };
  next();
  return true;
}

export function stopSpeaking() {
  voiceToken++;
  if (voiceSupport.tts) window.speechSynthesis.cancel();
}

const VOICE_ERRORS = {
  "not-allowed": "denied", "service-not-allowed": "denied", "audio-capture": "no-device",
  "no-speech": "no-speech", network: "network", aborted: null,
};

// Слуша еден исказ. Враќа { stop, abort } или null ако прелистувачот не поддржува говор.
// onresult(text, { fallback }) · onerror(code): denied | no-device | no-speech | network | unsupported | error
export function listen({ lang = "mk", onstart, oninterim, onresult, onerror, onend } = {}) {
  if (!VoiceRec) { onerror?.("unsupported"); onend?.(); return null; }
  const locales = [VOICE_LOCALE[lang] || lang, ...(VOICE_STT_FALLBACK[lang] || [])];
  let idx = 0, rec = null, finalText = "", lastText = "", error = null, retry = false, stopped = false;

  const start = () => {
    finalText = ""; lastText = ""; error = null;
    rec = new VoiceRec();
    rec.lang = locales[idx];
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => onstart?.({ fallback: idx > 0 });
    rec.onresult = (e) => {
      let fin = "", interim = "";
      for (const r of e.results) { if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript; }
      finalText = fin.trim();
      lastText = (fin + interim).trim();
      oninterim?.(lastText);
    };
    rec.onerror = (e) => {
      if ((e.error === "language-not-supported" || e.error === "bad-grammar") && idx < locales.length - 1) { idx++; retry = true; return; }
      error = e.error in VOICE_ERRORS ? VOICE_ERRORS[e.error] : "error";
    };
    rec.onend = () => {
      if (retry) { retry = false; start(); return; }
      const text = finalText || lastText;
      if (text) onresult?.(text, { fallback: idx > 0 });
      else if (error) onerror?.(error);
      else if (!stopped) onerror?.("no-speech");
      onend?.();
    };
    try { rec.start(); } catch { onerror?.("error"); onend?.(); }
  };
  start();
  return {
    stop() { stopped = true; try { rec?.stop(); } catch {} },
    abort() { stopped = true; try { rec?.abort(); } catch {} },
  };
}
