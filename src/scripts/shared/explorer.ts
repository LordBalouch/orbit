/* ORBIT levels 4 to 6, the explorers in 3D: what the pages share. The side panel's pieces, the
   story from Wikipedia, the search box, the light's journey, the keys, the pointer and the
   labels. */

import { EN, LOCALE, tr } from "./language.ts";

export { PREFERS_STILL as STILL } from "./environment.ts";

export function element<T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
export const elements = <T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T[] => [...root.querySelectorAll<T>(selector)];

export const fmt = new Intl.NumberFormat(LOCALE);
export const fmt1 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
export const fmt3 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });

const ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
export const escapeHtml = (s: unknown): string =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** What is selected: a kind of thing and its index. */
export interface Selection<Kind extends string = string> {
  kind: Kind;
  k: number;
}
export const sameSelection = (a: Selection | null, b: Selection | null): boolean =>
  Boolean(a && b && a.kind === b.kind && a.k === b.k);

/** A fact row: label, value, and whether the value is HTML already. */
export type Fact = readonly [label: string, value: string, html?: boolean] | null;
export const facts = (rows: readonly Fact[]): string =>
  `<dl class="facts">${rows
    .filter((row): row is NonNullable<Fact> => row !== null)
    .map(([label, value, html]) => `<dt>${label}</dt><dd>${html ? value : escapeHtml(value)}</dd>`)
    .join("")}</dl>`;

const shorten = (v: string) => v.replace(" millioner", " mill.").replace(" milliarder", " mrd.");
export const cells = (rows: readonly (readonly [string, string])[]): string =>
  `<div class="live">${rows.map(([label, value]) => `<div><span>${label}</span><b>${shorten(value)}</b></div>`).join("")}</div>`;

export const followLabel = (following: boolean): string =>
  following ? tr("Kamera låst", "Camera locked") : tr("Lås kamera", "Lock camera");
export const buttons = (following: boolean, extra = ""): string =>
  `<div class="row"><button type="button" class="btn primary" data-act="follow" aria-pressed="${following}" title="${tr("Kameraet følger målet (F)", "The camera follows the target (F)")}">${followLabel(following)}</button>${extra}<button type="button" class="btn ghost" data-act="release">${tr("Slipp", "Release")} <kbd>Esc</kbd></button></div>`;

// ---------- the story from Wikipedia ----------
interface WikiSummary {
  type?: string;
  description?: string;
  extract?: string;
  thumbnail?: { source: string };
  content_urls?: { desktop?: { page?: string } };
}
const wikiCache = new Map<string, Promise<WikiSummary | null>>();
function wikiSummary(lang: string, title: string): Promise<WikiSummary | null> {
  const key = `${lang}:${title}`;
  let summary = wikiCache.get(key);
  if (!summary) {
    summary = fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    )
      .then((r) => (r.ok ? (r.json() as Promise<WikiSummary>) : null))
      .catch(() => null);
    wikiCache.set(key, summary);
  }
  return summary;
}

/** Where to look for a story: language, title, and a note to show with it. */
export type StoryTry = readonly [lang: "no" | "en", title: string, note?: string];
const FROM_ENGLISH = "fra engelsk Wikipedia";
/** Try the Norwegian article first, then the English one, for an English title. */
export const bothWikis = (title: string): StoryTry[] => [
  ["no", title],
  ["en", title, FROM_ENGLISH],
];
export const englishWiki = (title: string): StoryTry[] => [["en", title, FROM_ENGLISH]];

const ABOUT_SPACE =
  /galakse|galaxy|cluster|hop|supercluster|quasar|kvasar|universe|univers|radiation|stråling/i;

/** The story from Wikipedia into #wiki: the first try that has an article about the right kind
    of thing. stillWanted() says whether the same target is still locked. */
export async function story(
  tries: readonly StoryTry[],
  none: string,
  stillWanted: () => boolean,
  about = ABOUT_SPACE,
): Promise<void> {
  const box = element("#wiki");
  const list = EN
    ? tries.filter(([lang]) => lang === "en").map(([lang, title]): StoryTry => [lang, title])
    : tries;
  for (const [lang, title, note] of list) {
    if (!title) continue;
    // One at a time, in order of preference: the first good article wins.
    // oxlint-disable-next-line no-await-in-loop
    const s = await wikiSummary(lang, title);
    if (!stillWanted()) return;
    if (
      s?.extract &&
      s.type !== "disambiguation" &&
      about.test(`${s.description ?? ""} ${s.extract}`)
    ) {
      const image = s.thumbnail?.source;
      const text =
        s.extract.length > 700 ? `${s.extract.slice(0, 700).replace(/\s+\S*$/, "")} …` : s.extract;
      box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}${note ? ` <span class="muted">· ${escapeHtml(note)}</span>` : ""}</div>
        ${image ? `<img src="${escapeHtml(image)}" alt="" loading="lazy">` : ""}
        <p>${escapeHtml(text)}</p>
        <a href="${escapeHtml(s.content_urls?.desktop?.page)}" target="_blank" rel="noopener">${tr("Les hele artikkelen ↗", "Read the full article ↗")}</a>
        <div class="note">${tr("Tekst fra Wikipedia, CC BY-SA 4.0.", "Text from Wikipedia, CC BY-SA 4.0.")}</div>`;
      return;
    }
  }
  if (stillWanted())
    box.innerHTML = `<div class="kicker">${tr("Historien", "The story")}</div><p class="muted">${escapeHtml(none)}</p>`;
}

// ---------- search ----------
export interface SearchEntry<S> {
  selection: S;
  /** Everything to match, in lower case. */
  text: string;
  label: string;
  sub: string;
}
export interface Search {
  open(): void;
  close(): void;
  isOpen(): boolean;
}

/** The search box. suggest: the labels to show before anything is typed. */
export function setupSearch<S>(
  entries: readonly SearchEntry<S>[],
  suggest: readonly string[],
  goTo: (selection: S) => void,
): Search {
  const box = element("#search");
  const input = element<HTMLInputElement>("#search input");
  const results = element("#search ul");
  let hits: SearchEntry<S>[] = [];
  let cursor = 0;
  function find(query: string) {
    const q = query.trim().toLowerCase();
    if (q) {
      const starts = (e: SearchEntry<S>) =>
        Number(e.text.split(/\s+/).some((w) => w.startsWith(q)));
      hits = entries
        .filter((e) => e.text.includes(q))
        .sort((a, b) => starts(b) - starts(a) || a.label.length - b.label.length)
        .slice(0, 10);
    } else {
      hits = suggest
        .map((label) => entries.find((e) => e.label === label))
        .filter((e): e is SearchEntry<S> => Boolean(e));
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits
          .map(
            (e, k) =>
              `<li><button type="button" data-k="${k}" aria-selected="${k === cursor}"><span>${escapeHtml(e.label)}</span><small>${escapeHtml(e.sub)}</small></button></li>`,
          )
          .join("")
      : `<li class="muted empty">${tr("Ingen treff.", "No match.")}</li>`;
  }
  const open = () => {
    box.hidden = false;
    input.value = "";
    find("");
    input.focus();
  };
  const close = () => {
    box.hidden = true;
  };
  const choose = (e: SearchEntry<S>) => {
    close();
    goTo(e.selection);
  };
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      elements("button", results).forEach((b, k) =>
        b.setAttribute("aria-selected", String(k === cursor)),
      );
    } else if (e.key === "Enter" && hits[cursor]) choose(hits[cursor]);
    else if (e.key === "Escape") close();
  });
  results.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("button[data-k]");
    if (button) choose(hits[Number(button.dataset.k)]);
  });
  box.addEventListener("click", (e) => {
    if (e.target === box) close();
  });
  element("#open-search").addEventListener("click", open);
  return { open, close, isOpen: () => !box.hidden };
}

/** About, and the analysis panel. */
export function setupPanels(charts: () => { resize(): void } | null): void {
  const about = element("#about");
  element("#open-about").addEventListener("click", () => {
    about.hidden = false;
  });
  about.addEventListener("click", (e) => {
    const from = e.target as Element;
    if (from === about || from.closest("[data-close]")) about.hidden = true;
  });
  const toggle = element("#toggle-analysis");
  toggle.addEventListener("click", () => {
    const closed = document.body.classList.toggle("no-analysis");
    toggle.setAttribute("aria-pressed", String(!closed));
    setTimeout(() => charts()?.resize(), 50);
  });
}

// ---------- the light's journey ----------
/** The buttons of the light's journey: pause, play and faster, at the speeds given. */
const warpButtons = (play: number, faster: number) =>
  EN
    ? ([
        [0, "❚❚", "Pause (space)"],
        [play, "▶ The light&#39;s journey", "Play the light&#39;s journey (2)"],
        [faster, "▶▶", "Faster (3)"],
      ] as const)
    : ([
        [0, "❚❚", "Pause (mellomrom)"],
        [play, "▶ Lysets reise", "Spill av lysets reise (2)"],
        [faster, "▶▶", "Raskere (3)"],
      ] as const);

/** The light's journey: a clock on a log10 scale of time (Gyr on levels 5 and 6, Myr on level
    4), from min to max (all light that has reached us), with the buttons in #warp and the slider
    #year. speeds: play and faster, in log10 units per second. */
export class LightClock {
  readonly min: number;
  readonly max: number;
  /** log10 units per second. */
  speed = 0;
  dragging = false;
  private at: number;
  private since = performance.now();
  private speedBefore: number;
  private readonly warps: ReturnType<typeof warpButtons>;

  constructor(min: number, max: number, speeds: readonly [number, number] = [0.25, 0.7]) {
    this.min = min;
    this.max = max;
    this.at = max;
    this.speedBefore = speeds[0];
    this.warps = warpButtons(...speeds);
    const warp = element("#warp");
    warp.innerHTML =
      this.warps
        .map(
          ([speed, label, title]) =>
            `<button type="button" data-w="${speed}" title="${title}">${label}</button>`,
        )
        .join("") +
      `<button type="button" data-all title="${tr("Vis alt lys som har nådd oss (A)", "Show all the light that has reached us (A)")}">${tr("ALT", "ALL")}</button>`;
    warp.addEventListener("click", (e) => {
      const button = (e.target as Element).closest<HTMLElement>("button");
      if (!button) return;
      if (button.dataset.all !== undefined) this.showAll();
      else this.setSpeed(Number(button.dataset.w));
    });
    const year = element<HTMLInputElement>("#year");
    year.min = String(min);
    year.max = String(max);
    year.step = "0.001";
    year.addEventListener("input", () => {
      this.dragging = true;
      this.set(Number(year.value));
    });
    year.addEventListener("change", () => {
      this.dragging = false;
    });
  }

  now(): number {
    return Math.min(this.max, this.at + ((performance.now() - this.since) / 1000) * this.speed);
  }

  set(u: number): void {
    this.at = Math.min(this.max, Math.max(this.min, u));
    this.since = performance.now();
  }

  setSpeed(speed: number): void {
    this.set(this.now());
    if (speed === 0 && this.speed !== 0) this.speedBefore = this.speed;
    if (speed > 0 && this.now() >= this.max - 0.01) this.set(this.min);
    this.speed = speed;
    elements("#warp button[data-w]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.w) === speed)),
    );
  }

  showAll(): void {
    this.setSpeed(0);
    this.set(this.max);
  }

  /** Whether all the light that has reached us is shown. */
  all(): boolean {
    return this.now() >= this.max - 1e-3;
  }

  toggle(): void {
    this.setSpeed(this.speed === 0 ? this.speedBefore : 0);
  }

  /** Keys 1, 2 and 3. */
  key(k: number): void {
    this.setSpeed(this.warps[k - 1][0]);
  }
}

/** Keys shared by the pages. first(event) sees each key before the shared ones, and returns
    true when it has dealt with it. */
export function setupKeys(handlers: {
  search: Search;
  clock: LightClock;
  follow(): void;
  escape(): void;
  first?(event: KeyboardEvent): boolean;
}): void {
  const about = element("#about");
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (handlers.search.isOpen()) handlers.search.close();
      else handlers.search.open();
      return;
    }
    if ((e.target as Element).closest("input[type=search], textarea")) return;
    const key = e.key.toLowerCase();
    if (handlers.first?.(e)) return;
    if (e.key === "/") {
      e.preventDefault();
      handlers.search.open();
    } else if (e.key === " ") {
      e.preventDefault();
      handlers.clock.toggle();
    } else if (["1", "2", "3"].includes(e.key)) handlers.clock.key(Number(e.key));
    else if (key === "a") handlers.clock.showAll();
    else if (key === "f") handlers.follow();
    else if (e.key === "Escape") {
      if (!about.hidden) about.hidden = true;
      else handlers.escape();
    }
  });
}

// ---------- the pointer and the labels ----------
export type Point = readonly [number, number, number];
/** What the pages need from the scene to place things on the screen. */
export interface ScreenScene {
  screen(p: Point): { x: number; y: number } | null;
  /** Set once the scene has been sized. */
  width?: number;
  height?: number;
}

/** Hovering and clicking in the scene. pick(x, y, radius) finds what is under the pointer;
    tipOf gives the tooltip's title and line. Returns hover(), to call now and then. */
export function setupPointer<S extends Selection>(options: {
  pick(x: number, y: number, radius: number): S | null;
  tipOf(selection: S): readonly [string, string];
  select(selection: S | null, fly?: boolean): void;
  state: { selection: S | null; following: boolean };
  /** Whether picking is on (it is not while a simulation runs). */
  enabled?(): boolean;
  /** Whether a click selects (hovering may still show what is there). */
  clickable?(): boolean;
}): () => void {
  const { pick, tipOf, select, state, enabled = () => true, clickable = () => true } = options;
  const canvas = element("#gl");
  const tip = element("#tip");
  let down: { x: number; y: number } | null = null;
  let hoverAt: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    down = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointermove", (e) => {
    hoverAt = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointerleave", () => {
    hoverAt = null;
    tip.hidden = true;
  });
  canvas.addEventListener("pointerup", (e) => {
    if (
      !down ||
      !enabled() ||
      !clickable() ||
      Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4
    )
      return;
    const r = canvas.getBoundingClientRect();
    const found = pick(e.clientX - r.left, e.clientY - r.top, 8);
    if (found && !sameSelection(found, state.selection)) select(found, true);
    else if (!found && state.selection && !state.following) select(null);
  });
  return function hover() {
    if (!hoverAt || !enabled()) return;
    const r = canvas.getBoundingClientRect();
    const found = pick(hoverAt.x - r.left, hoverAt.y - r.top, 6);
    canvas.style.cursor = found ? "pointer" : "grab";
    if (!found) {
      tip.hidden = true;
      return;
    }
    const [title, line] = tipOf(found);
    tip.hidden = false;
    tip.style.transform = `translate(${hoverAt.x + 14}px, ${hoverAt.y + 12}px)`;
    tip.innerHTML = `<b>${escapeHtml(title)}</b><span>${escapeHtml(line)}</span>`;
  };
}

export interface Label {
  el: HTMLElement;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Labels placed in order, none on top of another; a label whose point sits almost on a point
    already named is left out. */
export class Labeller {
  private readonly box = element("#labels");
  private readonly scene: ScreenScene;
  private placed: Box[] = [];
  private points: { x: number; y: number }[] = [];

  constructor(scene: ScreenScene) {
    this.scene = scene;
  }

  make(text: string, className: string): HTMLElement {
    const el = document.createElement("span");
    el.className = `label ${className}`;
    el.textContent = text;
    this.box.appendChild(el);
    return el;
  }

  begin(all: readonly Label[]): void {
    for (const label of all) label.el.hidden = true;
    this.placed = [];
    this.points = [];
  }

  put(label: Label, p: Point | null, important = false): boolean {
    const s = p && this.scene.screen(p);
    const { width = 0, height = 0 } = this.scene;
    if (!s || s.x < -50 || s.x > width + 50 || s.y < -20 || s.y > height + 20) return false;
    if (!important && this.points.some((q) => (q.x - s.x) ** 2 + (q.y - s.y) ** 2 < 20 * 20))
      return false;
    const w = (label.el.textContent ?? "").length * 6.6 + 6;
    const free = (b: Box) =>
      !this.placed.some(
        (o) => b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h,
      );
    const spot = [
      [9, -8],
      [9, 8],
      [-w - 9, -8],
    ]
      .map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, w, h: 14 }))
      .find((b) => important || free(b));
    if (!spot) return false;
    this.placed.push(spot);
    this.points.push(s);
    label.el.hidden = false;
    label.el.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
    return true;
  }
}

/** Fetch a data file as JSON. */
export async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(`data/${path}.json`);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return (await r.json()) as T;
}

/** Write the hash, or remove it when empty. */
export function writeHash(hash: URLSearchParams): void {
  window.history.replaceState(
    null,
    "",
    hash.toString() ? `#${hash}` : location.pathname + location.search,
  );
}
