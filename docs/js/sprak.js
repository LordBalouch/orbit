/* ORBIT: the language, Norwegian or English.

   The pages are written in Norwegian. An element with data-en="…" gets that HTML instead when
   the language is English, and data-en-title, data-en-placeholder, data-en-aria-label and
   data-en-content do the same for those attributes. Text made in JavaScript uses tr(no, en),
   so both languages stand side by side in the code.

   The language is, in order: ?lang=en or ?lang=no in the address (and then remembered), the
   visitor's earlier choice, and the browser's language (Norwegian for nb, nn and no, English
   for everything else). */

const KEY = "orbit-sprak";

// The switch is shown, and the browser's language decides for a first visit. Set to false to hide
// the switch and give Norwegian unless ?lang=en asks for English.
export const BUTTON = true;

function pick() {
  // Outside a browser (the tests run some modules in Node): Norwegian.
  if (typeof location === "undefined") return "no";
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "en" || q === "no") {
    try {
      localStorage.setItem(KEY, q);
    } catch {
      // not remembered
    }
    return q;
  }
  try {
    const s = localStorage.getItem(KEY);
    if (s === "en" || s === "no") return s;
  } catch {
    // no storage
  }
  if (!BUTTON) return "no";
  const langs = (navigator.languages || [navigator.language || ""]).map((l) => l.toLowerCase());
  return langs.some((l) => /^(nb|nn|no)\b/.test(l)) ? "no" : "en";
}

export const lang = pick();
export const EN = lang === "en";
export const LOCALE = EN ? "en-GB" : "nb-NO";
// Wikipedia in the visitor's language.
export const WIKI = EN ? "en" : "no";

// One piece of text in both languages.
export const tr = (no, en) => (EN ? en : no);

// A source as the data writes it ("Miller-Jones mfl. 2021"), in the visitor's language.
export const cite = (s) => (EN && s ? String(s).replace(/\bmfl\./g, "et al.").replace(/\bposisjon\b/g, "position")
  .replace(/Gaia-samarbeidet/g, "Gaia Collaboration").replace(/\bog\b/g, "and") : s);

const ATTRS = ["title", "placeholder", "aria-label", "content", "alt"];

// Swap the Norwegian text in the page (or under root) for the English.
export function apply(root = document) {
  if (!EN) return;
  document.documentElement.lang = "en";
  for (const el of root.querySelectorAll("[data-en]")) el.innerHTML = el.dataset.en;
  for (const a of ATTRS) for (const el of root.querySelectorAll(`[data-en-${a}]`)) el.setAttribute(a, el.getAttribute(`data-en-${a}`));
}

export function set(l) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    // only this page
  }
  const u = new URL(location.href);
  u.searchParams.delete("lang");
  location.href = u.href;
}

// The NO / EN switch, in the tools in the top right (or the header of the about page).
export function button() {
  const tools = document.querySelector(".hud-tr .tools") || document.querySelector(".doc-head");
  if (!BUTTON || !tools || tools.querySelector(".lang-btn")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "btn lang-btn";
  b.title = tr("Switch to English", "Bytt til norsk");
  b.innerHTML = EN ? "<b>EN</b> · NO" : "<b>NO</b> · EN";
  b.addEventListener("click", () => set(EN ? "no" : "en"));
  tools.appendChild(b);
}

if (typeof document !== "undefined") apply();
