/* ORBIT, theme: the cosmic calendar. The history of the universe as one year, on a line that
   ends at midnight on New Year's Eve, today. Zooming in towards midnight goes from billions of
   years to the last few hundred: all of written history fits in the last eleven seconds.

   The layout: today is at the right edge, the past to the left. The zoom is the log10 of how many
   years the screen spans; an event is in focus when it is a third of the way in from the left. */

import { arrival, setupNav, warpReady } from "../shared/warp.ts";
import { setupGrid } from "./grid.ts";
import { setupFloor, type Floor } from "./floor.ts";
import { setupEve } from "./eve.ts";
import { setupList } from "./list.ts";
import { setupQuiz } from "./quiz.ts";
import { pictureOf } from "./month-pictures.ts";
import { escapeHtml } from "../shared/explorer.ts";
import { sizeNote } from "../shared/sound.ts";
import { EN, tr } from "../shared/language.ts";
import {
  LEGACY_EVENT_KEYS,
  SCALE,
  SCALES,
  SPAN,
  MONTH_DAYS,
  YEARS_PER_SECOND,
  YEAR_SECONDS,
  calendarDate,
  calendarEvents,
  futureEvents,
} from "./timeline.ts";
import {
  KINDS,
  MONTHS,
  SHORT_MONTHS,
  agoText,
  relationText,
  dayText,
  sig,
  fmt2,
  shortAgo,
  twoDigits,
  whenText,
} from "./words.ts";

const LEVEL = 9;
/** What has happened, on the line and in the calendar, and what is to come, in the calendar's
    next year only. */
const PAST = calendarEvents(EN);
const EVENTS = [...PAST, ...futureEvents(EN)];
// ---------- the zoom ----------
const FOCUS = 2 / 3; // an event in focus is this far from the right edge, as a share of the span
const ZOOM_MAX = Math.log10(SPAN * 1.05);
const ZOOM_MIN = Math.log10(90);
const clampZoom = (z: number) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
const zoomOf = (i: number) => clampZoom(Math.log10(EVENTS[i].age / FOCUS));

/** How much the line spans, in years and in calendar time. */
function spanText(zoom: number): string {
  const years = 10 ** zoom;
  const s = years / YEARS_PER_SECOND;
  const calendar =
    s >= 2 * 86400
      ? tr(`${sig.format(s / 86400)} dager`, `${sig.format(s / 86400)} days`)
      : s >= 7200
        ? tr(`${sig.format(s / 3600)} timer`, `${sig.format(s / 3600)} hours`)
        : s >= 120
          ? tr(`${sig.format(s / 60)} minutter`, `${sig.format(s / 60)} minutes`)
          : tr(`${sig.format(s)} sekunder`, `${sig.format(s)} seconds`);
  return tr(
    `Linja viser ${shortAgo(years).replace(" år", "")} år, ${calendar} i kalenderen`,
    `The line shows ${shortAgo(years)}, ${calendar} in the calendar`,
  );
}

// ---------- the page ----------
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
const canvas = element<HTMLCanvasElement>("#gl");
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
const slider = element<HTMLInputElement>("#cal-zoom");
const playButton = element("[data-cal=play]");
const card = {
  kicker: element("#cal-kicker"),
  name: element("#cal-name"),
  when: element("#cal-when"),
  ago: element("#cal-ago"),
  text: element("#cal-text"),
  relation: element("#cal-rel"),
};
const widthLabel = element("#cal-width");

let width = 0;
let height = 0;
let pixelRatio = 1;
function resize(): void {
  pixelRatio = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
}

// ---------- drawing ----------
const STARS = Array.from({ length: 260 }, (_, k) => ({
  x: ((k * 7919) % 1000) / 1000,
  y: ((k * 104729) % 997) / 997,
  alpha: 0.2 + ((k * 31) % 7) / 10,
}));
const RIGHT_MARGIN = 70; // px from the right edge of the screen to midnight
const leftEdge = () => (width > 900 ? 380 : 16); // the card covers the left of the screen
const MONO_FONT = "11px JetBrains Mono, ui-monospace, monospace";
const LABEL_FONT = "600 13px Inter, system-ui, sans-serif";

interface Tick {
  /** Calendar seconds from 1 January. */
  at: number;
  label: string;
  /** A label without a tick mark (month names sit in the middle of the month). */
  labelOnly?: boolean;
}
type TickUnit = "day" | "hour" | "min" | "sec" | "sub";
const TICK_STEPS: readonly (readonly [number, TickUnit])[] = [
  [86400 * 10, "day"],
  [86400 * 5, "day"],
  [86400 * 2, "day"],
  [86400, "day"],
  [3600 * 12, "hour"],
  [3600 * 6, "hour"],
  [3600 * 3, "hour"],
  [3600, "hour"],
  [1800, "min"],
  [600, "min"],
  [300, "min"],
  [120, "min"],
  [60, "min"],
  [30, "sec"],
  [10, "sec"],
  [5, "sec"],
  [2, "sec"],
  [1, "sec"],
  [0.5, "sub"],
  [0.2, "sub"],
  [0.1, "sub"],
  [0.05, "sub"],
];

function tickLabel(before: number, unit: TickUnit): string {
  if (before === 0) return tr("midnatt", "midnight");
  const date = calendarDate(Math.max(0, before - 1e-3) * YEARS_PER_SECOND);
  const timeOfDay = (86400 - (before % 86400)) % 86400;
  const hh = Math.floor(timeOfDay / 3600 + 1e-9);
  const mm = Math.floor((timeOfDay % 3600) / 60 + 1e-9);
  const ss = Math.round(timeOfDay % 60) % 60;
  switch (unit) {
    case "day":
      return dayText(date, SHORT_MONTHS);
    case "hour":
      return hh === 0 ? dayText(date, SHORT_MONTHS) : `${twoDigits(hh)}:00`;
    case "min":
      return `${twoDigits(hh)}:${twoDigits(mm)}`;
    case "sec":
      return `${twoDigits(hh)}:${twoDigits(mm)}:${twoDigits(ss)}`;
    default:
      return `${fmt2.format(60 - before)} s`;
  }
}

/** Month boundaries with the name in the middle of the month, or days, hours, minutes or seconds,
    at most nine across. */
function ticks(spanSeconds: number): Tick[] {
  const out: Tick[] = [];
  if (spanSeconds > 60 * 86400) {
    // Every month, or every second month when the screen is narrow.
    const every = spanSeconds > 200 * 86400 && width < 1100 ? 2 : 1;
    let start = 0;
    MONTH_DAYS.forEach((days, month) => {
      out.push({ at: start, label: "" });
      if (month % every === 0)
        out.push({ at: start + days * 43200, label: SHORT_MONTHS[month], labelOnly: true });
      start += days * 86400;
    });
    return out;
  }
  const [step, unit] =
    [...TICK_STEPS].reverse().find(([s]) => spanSeconds / s <= 9) ?? TICK_STEPS[0];
  for (let n = 0; n * step <= spanSeconds * 1.001; n++) {
    const before = n * step;
    out.push({ at: YEAR_SECONDS - before, label: tickLabel(before, unit) });
  }
  return out;
}

interface Hit {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
}
let hits: Hit[] = [];

function drawBackground(): void {
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#cbd5e1";
  for (const star of STARS) {
    ctx.globalAlpha = star.alpha * 0.5;
    ctx.fillRect(star.x * width, star.y * height, 1, 1);
  }
  ctx.globalAlpha = 1;
}

/** The line, brighter towards today, ending in a dot at midnight. */
function drawLine(right: number, cy: number): void {
  const gradient = ctx.createLinearGradient(0, 0, right, 0);
  gradient.addColorStop(0, "rgba(196,181,253,0.15)");
  gradient.addColorStop(1, "rgba(34,211,238,0.85)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, cy - 1, right, 2);
  ctx.fillStyle = "#f0fbff";
  ctx.beginPath();
  ctx.arc(right, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(tr("I dag", "Today"), right, cy - 14);
}

/** Calendar ticks above the line, the same moments in real years below. */
function drawTicks(
  spanSeconds: number,
  xOf: (age: number) => number,
  right: number,
  cy: number,
): void {
  ctx.font = MONO_FONT;
  for (const tick of ticks(spanSeconds)) {
    const age = (YEAR_SECONDS - tick.at) * YEARS_PER_SECOND;
    const x = xOf(age);
    if (x < 8 || x > right + 1) continue;
    ctx.fillStyle = "rgba(159,179,200,0.35)";
    if (!tick.labelOnly) ctx.fillRect(Math.round(x), cy - 6, 1, 12);
    if (age === 0 || !tick.label) continue;
    ctx.fillStyle = "#9fb3c8";
    ctx.fillText(tick.label, x, cy + 26);
    ctx.fillStyle = "#5f7186";
    ctx.fillText(shortAgo(age), x, cy + 42);
  }
}

const LABEL_ROWS = [-70, -118, -166, 124, 172];

/** The events: a dot on the line, and a label above or below, the one in focus first; a label
    that would overlap one already placed is left out. */
function drawEvents(xOf: (age: number) => number, left: number, right: number, cy: number): void {
  const shown = EVENTS.map((event, index) => ({ event, index, x: xOf(event.age) })).filter(
    (q) => q.x > -20 && q.x < right + 20,
  );
  for (const { event, index, x } of shown) {
    ctx.fillStyle = KINDS[event.kind].color;
    ctx.beginPath();
    ctx.arc(x, cy, index === focus ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const order = [...shown].sort(
    (a, b) => Number(b.index === focus) - Number(a.index === focus) || b.x - a.x,
  );
  const placed: { row: number; x: number; w: number }[] = [];
  hits = [];
  for (const { event, index, x } of order) {
    const when = whenText(event.age);
    ctx.font = MONO_FONT;
    const whenWidth = ctx.measureText(when).width;
    ctx.font = LABEL_FONT;
    const w = Math.max(ctx.measureText(event.name).width, whenWidth, 70) + 14;
    const lx = Math.max(left + w / 2, Math.min(width - w / 2 - 8, x));
    const row = LABEL_ROWS.find(
      (r) => !placed.some((p) => p.row === r && Math.abs(p.x - lx) < (p.w + w) / 2 + 6),
    );
    if (row === undefined || x < left - 10) continue;
    placed.push({ row, x: lx, w });
    const y = cy + row;
    const color = KINDS[event.kind].color;
    ctx.strokeStyle = index === focus ? color : "rgba(159,179,200,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, cy + (row < 0 ? -6 : 6));
    ctx.lineTo(lx, row < 0 ? y + 6 : y - 16);
    ctx.stroke();
    ctx.fillStyle = index === focus ? "#f0fbff" : "#cfdceb";
    ctx.fillText(event.name, lx, y);
    ctx.font = MONO_FONT;
    ctx.fillStyle = color;
    ctx.fillText(when, lx, y - 16);
    hits.push({ index, x: lx, y: y - 8, w, h: 34 }, { index, x, y: cy, w: 16, h: 16 });
  }
}

function draw(zoom: number): void {
  const span = 10 ** zoom;
  const left = leftEdge();
  const right = width - RIGHT_MARGIN;
  const pxPerYear = (right - left) / span;
  const xOf = (age: number) => right - age * pxPerYear;
  const cy = Math.round(height * 0.55);
  drawBackground();
  drawLine(right, cy);
  drawTicks(span / YEARS_PER_SECOND, xOf, right, cy);
  drawEvents(xOf, left, right, cy);
}

// ---------- state ----------
let zoom = ZOOM_MAX;
let target = zoom;
let playing = false;
let focus = 0;
let pinned = -1;
let last = performance.now();
let shownCard = -1;

function nearest(z: number): number {
  let best = 0;
  PAST.forEach((_, i) => {
    if (Math.abs(zoomOf(i) - z) <= Math.abs(zoomOf(best) - z)) best = i;
  });
  return best;
}

function showCard(index: number): void {
  focus = index;
  if (index === shownCard) return;
  grid.mark(index);
  if (view === "floor") floor?.focus(index);
  shownCard = index;
  const event = EVENTS[index];
  card.kicker.textContent = KINDS[event.kind].label;
  card.name.textContent = event.name;
  card.when.textContent = whenText(event.age);
  card.ago.textContent = agoText(event.age);
  card.text.textContent = event.text;
  card.relation.textContent = relationText(event.age);
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.delete("hendelse");
  hash.set("event", event.key);
  history.replaceState(null, "", `#${hash}`);
}

function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    target = Math.max(ZOOM_MIN, target - dt * ((ZOOM_MAX - ZOOM_MIN) / 60));
    if (target <= ZOOM_MIN) setPlaying(false);
  }
  if (view !== "line") {
    if (dirty) drawBackground();
    dirty = false;
    requestAnimationFrame(frame);
    return;
  }
  zoom += (target - zoom) * Math.min(1, dt * 6);
  draw(zoom);
  slider.value = String(Math.round(((ZOOM_MAX - zoom) / (ZOOM_MAX - ZOOM_MIN)) * 1000));
  showCard(pinned >= 0 ? pinned : nearest(zoom));
  widthLabel.textContent = spanText(zoom);
  requestAnimationFrame(frame);
}

function goTo(index: number): void {
  setPlaying(false);
  pinned = Math.max(0, Math.min(PAST.length - 1, index));
  target = zoomOf(pinned);
}

function unpin(): void {
  pinned = -1;
}

function setPlaying(on: boolean): void {
  playing = on;
  if (on) unpin();
  if (on && target <= ZOOM_MIN + 0.01) zoom = target = ZOOM_MAX;
  playButton.textContent = on
    ? "❚❚ Pause"
    : tr("▶ Fra Big Bang til i dag", "▶ From the Big Bang to today");
}

// ---------- input ----------
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    setPlaying(false);
    unpin();
    target = clampZoom(target + e.deltaY * 0.0025);
  },
  { passive: false },
);
canvas.addEventListener("click", (e) => {
  if (view !== "line") return;
  const hit = hits.find(
    (q) => Math.abs(e.clientX - q.x) <= q.w / 2 && Math.abs(e.clientY - q.y) <= q.h / 2,
  );
  if (hit) goTo(hit.index);
});
slider.addEventListener("input", () => {
  setPlaying(false);
  unpin();
  target = zoom = ZOOM_MAX - (Number(slider.value) / 1000) * (ZOOM_MAX - ZOOM_MIN);
});
element(".cal-bar").addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLElement>("[data-cal]");
  if (!button) return;
  if (button.dataset.cal === "play") setPlaying(!playing);
  else goTo(focus + (button.dataset.cal === "next" ? 1 : -1));
});
addEventListener("keydown", (e) => {
  const from = e.target as Element;
  if (from.closest?.("input, textarea") && from !== slider) return;
  if (view === "floor") {
    if (floor?.walkingSelf()) {
      if (e.key === "Escape" && !document.querySelector(".overlay:not([hidden])")) floor.overview();
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft")
      showCard(Math.max(0, Math.min(EVENTS.length - 1, focus + (e.key === "ArrowRight" ? 1 : -1))));
    else if (e.key === "Escape" && !document.querySelector(".overlay:not([hidden])"))
      floor?.overview();
    return;
  }
  if (eve?.isOpen()) {
    if (e.key === "Escape" && !document.querySelector(".overlay:not([hidden])")) closeEve();
    return;
  }
  if (view === "grid") {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "Escape") stopTelling();
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const next = Math.max(
        0,
        Math.min(EVENTS.length - 1, focus + (e.key === "ArrowRight" ? 1 : -1)),
      );
      grid.showEvent(next);
      showCard(next);
    } else if (e.key === "Escape" && !document.querySelector(".overlay:not([hidden])")) grid.up();
    return;
  }
  if (e.key === "ArrowRight") goTo(focus + 1);
  else if (e.key === "ArrowLeft") goTo(focus - 1);
  else if (e.key === " ") {
    e.preventDefault();
    setPlaying(!playing);
  }
});
const about = element("#about");
/** Who made the pictures in this calendar, each once, with its licence and where it is from. */
function listCredits(): void {
  const seen = new Set<string>();
  const rows: string[] = [];
  for (const next of [false, true])
    for (let month = 0; month < 12; month++) {
      const p = pictureOf(month, next);
      if (seen.has(p.file + p.no)) continue;
      seen.add(p.file + p.no);
      const when = next ? `${MONTHS[month]} ${tr("neste år", "next year")}` : MONTHS[month];
      const license = p.license === "PD" ? tr("fri bruk", "public domain") : p.license;
      rows.push(
        `<li><b>${when.charAt(0).toUpperCase()}${when.slice(1)}:</b> ${escapeHtml(tr(p.no, p.en))}. <a href="${p.source}" target="_blank" rel="noopener">${escapeHtml(p.credit)}</a>, ${license}.</li>`,
      );
    }
  element("#cal-credits").innerHTML = rows.join("");
}
element("#open-about").addEventListener("click", () => {
  listCredits();
  about.hidden = false;
});
about.addEventListener("click", (e) => {
  const from = e.target as Element;
  if (from === about || from.closest("[data-close]")) about.hidden = true;
});
addEventListener("resize", () => {
  resize();
  dirty = true;
});

// ---------- the views: the calendar on the wall, the line, and the floor ----------
type View = "grid" | "line" | "floor";
let view: View = "grid";
/** The floor is made the first time it is shown. */
let floor: Floor | null = null;
let dirty = true;
const gridRoot = element("#cal-grid");
// The story: every event in turn, on its sheet, staying as long as its text needs.
let telling = 0;
function tellFrom(index: number): void {
  if (index >= EVENTS.length) {
    stopTelling();
    return;
  }
  grid.showEvent(index);
  showCard(index);
  sizeNote(index / (EVENTS.length - 1));
  const stay = Math.min(7000, 2600 + EVENTS[index].text.length * 30);
  telling = window.setTimeout(() => tellFrom(index + 1), stay);
}
function stopTelling(): void {
  if (!telling) return;
  clearTimeout(telling);
  telling = 0;
  grid.showEvent(focus);
}
const grid = setupGrid(gridRoot, EVENTS, {
  pick: (index) => showCard(index),
  tell: () => {
    if (telling) stopTelling();
    else {
      telling = -1; // told from now on, also while the first sheet is drawn
      tellFrom(focus >= EVENTS.length - 1 ? 0 : focus);
    }
  },
  telling: () => telling !== 0,
  interrupt: stopTelling,
  eve: () => openEve(),
});

// New Year's Eve as a clock, over the calendar, made the first time it is opened.
const eveRoot = element("#cal-eve");
let eve: ReturnType<typeof setupEve> | null = null;
function openEve(): void {
  stopTelling();
  if (view !== "grid") setView("grid");
  eve ??= setupEve(eveRoot, PAST, { pick: (index) => showCard(index), close: closeEve });
  gridRoot.hidden = true;
  eve.open();
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.set("view", "eve");
  history.replaceState(null, "", `#${hash}`);
}
function closeEve(): void {
  if (!eve?.isOpen()) return;
  eve.close();
  gridRoot.hidden = view !== "grid";
  const hash = new URLSearchParams(location.hash.slice(1));
  if (view === "grid") hash.delete("view");
  history.replaceState(null, "", `#${hash}`);
  gridRoot.querySelector<HTMLElement>("[data-act=eve]")?.focus();
}
const modes = [...document.querySelectorAll<HTMLElement>("#mode [data-mode]")];
function setView(next: View): void {
  stopTelling();
  closeEve();
  view = next;
  dirty = true;
  hits = [];
  setPlaying(false);
  document.body.classList.toggle("cal-grid-view", view === "grid");
  document.body.classList.toggle("cal-floor-view", view === "floor");
  if (view === "floor") {
    floor ??= setupFloor(element("#cal-floor"), element("#cal-floor-ui"), EVENTS, {
      pick: (index) => showCard(index),
    });
    floor.show(true);
    // From the whole year, unless an event further on than the Big Bang is chosen.
    floor.focus(focus, focus > 0);
  } else floor?.show(false);
  gridRoot.hidden = view !== "grid";
  for (const b of modes) b.setAttribute("aria-pressed", String(b.dataset.mode === view));
  if (view === "line") {
    pinned = Math.min(focus, PAST.length - 1);
    target = zoomOf(pinned);
  } else if (view === "grid") grid.showEvent(focus);
  const hash = new URLSearchParams(location.hash.slice(1));
  if (view !== "grid") hash.set("view", view);
  else hash.delete("view");
  history.replaceState(null, "", `#${hash}`);
}
for (const b of modes) b.addEventListener("click", () => setView(b.dataset.mode as View));

// ---------- all the events as a table ----------
/** Go to an event in the view that is open, from the table or the quiz. */
function goToEvent(index: number): void {
  closeEve();
  if (view === "line" && index >= PAST.length) setView("grid");
  if (view === "line") goTo(index);
  else {
    if (view === "grid") grid.showEvent(index);
    showCard(index);
  }
}
const list = setupList(element("#cal-list"), EVENTS, goToEvent);
element("#open-list").addEventListener("click", () => list.open());
const quiz = setupQuiz(element("#cal-quiz"), EVENTS, goToEvent);
element("#open-quiz").addEventListener("click", () => quiz.open());

// ---------- whose year: the universe's, the Earth's, the animals' or the humans' ----------
// Everything is worked out from the span as the page loads, so a new one loads the page again.
for (const b of document.querySelectorAll<HTMLElement>("#scale [data-scale]")) {
  b.setAttribute("aria-pressed", String(b.dataset.scale === SCALE));
  b.addEventListener("click", () => {
    const scale = b.dataset.scale ?? "universe";
    if (scale === SCALE || !(scale in SCALES)) return;
    const hash = new URLSearchParams(location.hash.slice(1));
    hash.delete("event");
    if (scale === "universe") hash.delete("scale");
    else hash.set("scale", scale);
    location.hash = hash.toString();
    location.reload();
  });
}

// ---------- your life in the calendar ----------
const BORN_KEY = "orbit-born";
const bornInput = element<HTMLInputElement>("#cal-born");
const youLine = element("#cal-you");
const youShow = element("#cal-you-show");
bornInput.max = String(new Date().getFullYear());
bornInput.value = localStorage.getItem(BORN_KEY) ?? "";
/** Your age in years, from the middle of the year you were born, or null. */
function yourAge(): number | null {
  const year = Math.round(Number(bornInput.value));
  if (!bornInput.value || year < 1900 || year > new Date().getFullYear()) return null;
  return Math.max(0.5, (Date.now() - Date.UTC(year, 6, 1)) / (365.25 * 864e5));
}
function showYou(): void {
  const age = yourAge();
  youShow.hidden = age === null;
  grid.setYou(age);
  if (age === null) {
    youLine.textContent = "";
    return;
  }
  const years = Math.floor(age);
  const seconds = fmt2.format(age / YEARS_PER_SECOND);
  youLine.textContent = tr(
    `Livet ditt, ${years} år, er de siste ${seconds} sekundene: fra ${whenText(age)}.`,
    `Your life, ${years} years, is the last ${seconds} seconds: from ${whenText(age)}.`,
  );
}
bornInput.addEventListener("change", () => {
  if (yourAge() === null) localStorage.removeItem(BORN_KEY);
  else localStorage.setItem(BORN_KEY, String(Math.round(Number(bornInput.value))));
  showYou();
});
youShow.addEventListener("click", () => {
  const age = yourAge();
  if (age === null) return;
  if (view !== "grid") setView("grid");
  grid.showAge(age);
});

// ---------- start ----------
resize();
arrival(LEVEL);
setupNav(LEVEL);
const hash = new URLSearchParams(location.hash.slice(1));
const wanted = hash.get("event") ?? hash.get("hendelse") ?? "";
const wantedIndex = EVENTS.findIndex((e) => e.key === (LEGACY_EVENT_KEYS[wanted] ?? wanted));
if (wantedIndex >= 0) {
  // The line has only what has happened; the future is in the calendar's next year.
  pinned = Math.min(wantedIndex, PAST.length - 1);
  zoom = target = zoomOf(pinned);
}
showCard(Math.max(0, wantedIndex));
const wantedView = hash.get("view");
setView(wantedView === "line" || wantedView === "floor" ? wantedView : "grid");
if (wantedView === "eve") openEve();
showYou();
if (view === "grid" && wantedIndex < 0) grid.up();
requestAnimationFrame(frame);
warpReady();
declare global {
  interface Window {
    __calendar?: unknown;
  }
}
window.__calendar = { EVENTS, zoomOf, goTo };
