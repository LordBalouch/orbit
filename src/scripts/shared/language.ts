/* ORBIT: the language, Norwegian or English.

   The pages are written in Norwegian. An element with data-en="…" gets that HTML instead when
   the language is English, and data-en-title, data-en-placeholder, data-en-aria-label,
   data-en-content and data-en-alt do the same for those attributes. Text made in code uses
   tr(no, en), so both languages stand side by side.

   The language is, in order: ?lang=en or ?lang=no in the address (and then remembered), the
   visitor's earlier choice, and the browser's language (Norwegian for nb, nn and no, English
   for everything else). */

export type Language = "no" | "en";

const STORAGE_KEY = "orbit-language";
/** Where the choice was remembered before the names in the code were English. */
const LEGACY_STORAGE_KEY = "orbit-sprak";

const isLanguage = (value: unknown): value is Language => value === "no" || value === "en";

function stored(): Language | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    return isLanguage(value) ? value : null;
  } catch {
    return null; // no storage
  }
}

function remember(language: Language): void {
  try {
    localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // only for this page
  }
}

function pick(): Language {
  // Outside a browser (the tests run some modules in Node): Norwegian.
  if (typeof location === "undefined") return "no";
  const asked = new URLSearchParams(location.search).get("lang");
  if (isLanguage(asked)) {
    remember(asked);
    return asked;
  }
  const earlier = stored();
  if (earlier) return earlier;
  const languages = (navigator.languages ?? [navigator.language ?? ""]).map((l) => l.toLowerCase());
  return languages.some((l) => /^(nb|nn|no)\b/.test(l)) ? "no" : "en";
}

export const language: Language = pick();
export const EN = language === "en";
export const LOCALE = EN ? "en-GB" : "nb-NO";
/** Wikipedia in the visitor's language. */
export const WIKI = EN ? "en" : "no";

/** One piece of text in both languages. */
export const tr = <T>(no: T, en: T): T => (EN ? en : no);

/** A source as the data writes it ("Miller-Jones mfl. 2021"), in the visitor's language. */
export function cite(source: string): string {
  if (!EN || !source) return source;
  return String(source)
    .replace(/\bmfl\./g, "et al.")
    .replace(/\bposisjon\b/g, "position")
    .replace(/Gaia-samarbeidet/g, "Gaia Collaboration")
    .replace(/\bog\b/g, "and");
}

const TRANSLATED_ATTRIBUTES = ["title", "placeholder", "aria-label", "content", "alt"];

/** Swap the Norwegian text in the page (or under root) for the English. */
export function translate(root: ParentNode = document): void {
  if (!EN) return;
  document.documentElement.lang = "en";
  for (const el of root.querySelectorAll<HTMLElement>("[data-en]")) {
    el.innerHTML = el.dataset.en ?? "";
  }
  for (const attribute of TRANSLATED_ATTRIBUTES) {
    for (const el of root.querySelectorAll(`[data-en-${attribute}]`)) {
      el.setAttribute(attribute, el.getAttribute(`data-en-${attribute}`) ?? "");
    }
  }
}

function switchTo(next: Language): void {
  remember(next);
  const url = new URL(location.href);
  url.searchParams.delete("lang");
  location.href = url.href;
}

/** The NO / EN switch, in the tools in the top right (or the header of the about page). */
export function addLanguageButton(): void {
  const tools = document.querySelector(".hud-tr .tools") ?? document.querySelector(".doc-head");
  if (!tools || tools.querySelector(".lang-btn")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "btn lang-btn";
  button.title = tr("Switch to English", "Bytt til norsk");
  button.innerHTML = EN ? "<b>EN</b> · NO" : "<b>NO</b> · EN";
  button.addEventListener("click", () => switchTo(EN ? "no" : "en"));
  tools.append(button);
}

if (typeof document !== "undefined") translate();
