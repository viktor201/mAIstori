// Патоказ: посреден сервер (Cloudflare Worker) за AI моделите.
//
// Го чува клучот за LiteLLM како тајна (LITELLM_KEY), па клучот никогаш не стига до прелистувачот.
// Сајтот праќа барања само тука, а серверот ги препраќа до LiteLLM со клучот.
//
//   POST /chat  JSON {messages, json?}       -> чатбот (qwen4-7)
//   POST /stt   multipart {file, language?}  -> говор во текст (whisper)
//   POST /tts   JSON {input, voice?}         -> текст во говор (omnivoice), враќа звук
//   GET  /      проверка дали серверот работи
//
// Поставки (Settings → Variables and Secrets во Cloudflare):
//   LITELLM_KEY      (Secret, задолжително)  клучот за LiteLLM
//   LITELLM_BASE     (по избор)  стандардно https://litellm.vezilka.ai/v1
//   ALLOWED_ORIGINS  (по избор)  сајтови што смеат да го користат, одделени со запирка
//   CHAT_MODEL, STT_MODEL, TTS_MODEL, TTS_VOICE  (по избор)

const DEFAULTS = {
  LITELLM_BASE: "https://litellm.vezilka.ai/v1",
  ALLOWED_ORIGINS: "https://viktor201.github.io,http://localhost:8000,http://localhost:8765,http://127.0.0.1:8000",
  CHAT_MODEL: "qwen4-7",
  STT_MODEL: "whisper",
  TTS_MODEL: "omnivoice",
  TTS_VOICE: "", // OmniVoice на VEZILKA бара празен глас и WAV (слајд 12 од презентацијата)
};
const LIMITS = { chatMessages: 24, chatChars: 24000, maxTokens: 700, audioBytes: 8 * 1024 * 1024, ttsChars: 800 };

export default {
  async fetch(request, env) {
    const cfg = { ...DEFAULTS, ...Object.fromEntries(Object.keys(DEFAULTS).filter((k) => env[k]).map((k) => [k, env[k]])) };
    const origin = request.headers.get("Origin") || "";
    const allowed = cfg.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
    const okOrigin = allowed.includes("*") || allowed.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": okOrigin ? origin || "*" : allowed[0] || "null",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
    const fail = (status, message) => json({ error: { message } }, status);

    if (request.method === "OPTIONS") return new Response(null, { status: okOrigin ? 204 : 403, headers: cors });
    const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
    if (request.method === "GET" && path === "/") return json({ ok: true, service: "patokaz-ai", key: !!env.LITELLM_KEY });
    if (!okOrigin) return fail(403, "Овој сајт нема дозвола да го користи серверот.");
    if (!env.LITELLM_KEY) return fail(500, "На серверот не е поставен LITELLM_KEY.");
    if (request.method !== "POST") return fail(405, "Дозволен е само POST.");

    const auth = { Authorization: `Bearer ${env.LITELLM_KEY}` };
    const base = cfg.LITELLM_BASE.replace(/\/+$/, "");
    const pass = async (res) => {
      const headers = new Headers(cors);
      const ct = res.headers.get("Content-Type");
      if (ct) headers.set("Content-Type", ct);
      if (!res.ok) {
        const text = await res.text();
        let message = `Грешка од моделот (${res.status}).`;
        try { message = JSON.parse(text)?.error?.message?.split("\n")[0] || message; } catch {}
        return fail(res.status >= 500 ? 502 : res.status, message);
      }
      return new Response(res.body, { status: res.status, headers });
    };

    try {
      if (path === "/chat") {
        const body = await request.json().catch(() => null);
        const messages = Array.isArray(body?.messages) ? body.messages.slice(-LIMITS.chatMessages) : null;
        if (!messages?.length) return fail(400, "Нема пораки.");
        const clean = messages
          .filter((m) => m && ["system", "user", "assistant"].includes(m.role) && typeof m.content === "string")
          .map((m) => ({ role: m.role, content: m.content.slice(0, LIMITS.chatChars) }));
        if (clean.reduce((a, m) => a + m.content.length, 0) > LIMITS.chatChars * 2) return fail(413, "Пораката е предолга.");
        const payload = {
          model: cfg.CHAT_MODEL,
          messages: clean,
          temperature: Math.min(1, Math.max(0, Number(body.temperature ?? 0.3))),
          max_tokens: Math.min(LIMITS.maxTokens, Number(body.max_tokens) || 400),
          chat_template_kwargs: { enable_thinking: false },
        };
        if (body.json) payload.response_format = { type: "json_object" };
        return pass(await fetch(`${base}/chat/completions`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(payload) }));
      }

      if (path === "/stt") {
        const len = Number(request.headers.get("Content-Length") || 0);
        if (len > LIMITS.audioBytes) return fail(413, "Снимката е предолга.");
        const form = await request.formData();
        const file = form.get("file");
        if (!file || typeof file === "string") return fail(400, "Нема снимка.");
        if (file.size > LIMITS.audioBytes) return fail(413, "Снимката е предолга.");
        const out = new FormData();
        out.append("model", cfg.STT_MODEL);
        out.append("file", file, file.name || "audio.webm");
        const lang = String(form.get("language") || "");
        if (/^[a-z]{2}$/.test(lang)) out.append("language", lang);
        out.append("response_format", "json");
        const res = await fetch(`${base}/audio/transcriptions`, { method: "POST", headers: auth, body: out });
        if (!res.ok) return pass(res);
        const data = await res.json();
        return json({ text: (data.text || "").trim(), language: data.language || lang || null });
      }

      if (path === "/tts") {
        const body = await request.json().catch(() => null);
        const input = String(body?.input || "").trim();
        if (!input) return fail(400, "Нема текст.");
        if (input.length > LIMITS.ttsChars) return fail(413, "Текстот е предолг.");
        const payload = { model: cfg.TTS_MODEL, input, voice: String(body.voice ?? cfg.TTS_VOICE).slice(0, 80), response_format: "wav" };
        if (body.speed) payload.speed = Math.min(2, Math.max(0.5, Number(body.speed) || 1));
        // OmniVoice понекогаш враќа „empty audio“; пробај до 3 пати.
        let res;
        for (let i = 0; i < 3; i++) {
          res = await fetch(`${base}/audio/speech`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
          if (res.ok || [400, 401, 403, 413, 429].includes(res.status) && !/empty audio/i.test(await res.clone().text())) break;
        }
        return pass(res);
      }

      return fail(404, "Непозната патека.");
    } catch (e) {
      return fail(502, "Серверот не може да стигне до моделите.");
    }
  },
};
