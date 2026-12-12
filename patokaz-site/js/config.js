// Поставки на сајтот. Сменете ги тука, без да го менувате app.js.
window.PATOKAZ_CONFIG = {
  // Подлога на мапата на Македонија. OpenStreetMap е бесплатен за мал сообраќај,
  // со задолжителен линк до авторите (attribution). За поголем сообраќај користете
  // свој провајдер со клуч, на пр. MapTiler: "https://api.maptiler.com/maps/streets/{z}/{x}/{y}.png?key=ВАШИОТ_КЛУЧ".
  // Празно ("") = мапа само со градови, без подлога.
  tileUrl: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  tileAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  // Адреса на посредниот сервер за AI (Cloudflare Worker од папката worker/), на пр.
  // "https://patokaz-ai.ВАШЕТО-ИМЕ.workers.dev". Клучот за LiteLLM НЕ се става тука.
  // Празно ("") = без AI: препознавање и читање со прелистувачот, локален планер.
  aiProxy: "",
  // Место што се отвора прв пат: "kc-majka-tereza" или "mvr-skopje".
  defaultPlace: "kc-majka-tereza",
};
