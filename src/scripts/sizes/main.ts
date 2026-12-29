/* ORBIT, theme: sizes. The page: the row of things drawn at the zoom, a card for the one in
   focus, and a slider, buttons and keys to move along. The things and the layout are in
   things.ts. */

import { arrival, setupNav, warpReady } from "../shared/warp.ts";
import { EN, tr } from "../shared/language.ts";
import {
  KIND_LABELS,
  LEGACY_THING_KEYS,
  gridStep,
  layOut,
  sizeLabel,
  sizeText,
  timesText,
  unsure,
  zoomRange,
  type Thing,
} from "./things.ts";
import { heightOf, saveHeight, savedHeight, youLine } from "./you.ts";
import { SizesScene } from "./scene.ts";
import { howText, lightLine, lightText } from "./measure.ts";
import { sizeNote } from "../shared/sound.ts";
import { LADDER, lengthsHtml, rungAt } from "./lengths.ts";
import { canOverlay, setupOverNorway } from "./over-norway.ts";
import { setupMassChart } from "./mass-chart.ts";
import { emptyText, volumeText } from "./volume.ts";
import { setupScale } from "./scale.ts";
import { loadOwn, setupOwn } from "./own.ts";
import { setupInfo } from "./info-panel.ts";
import {
  compareLabel,
  compareSentence,
  nearestStick,
  yardsticks,
  type Yardstick,
} from "./compare.ts";

const LEVEL = 8;
const THINGS = layOut(EN, loadOwn());
const ZOOM = zoomRange(THINGS);
const info = setupInfo();
const clampZoom = (z: number) => Math.max(ZOOM.min, Math.min(ZOOM.max, z));

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
const canvas = element<HTMLCanvasElement>("#gl");
const slider = element<HTMLInputElement>("#sz-zoom");
const playButton = element("[data-sz=play]");
const card = {
  kicker: element("#sz-kicker"),
  name: element("#sz-name"),
  size: element("#sz-size"),
  text: element("#sz-text"),
  relation: element("#sz-rel"),
  you: element("#sz-you"),
  how: element("#sz-how"),
  light: element("#sz-light"),
  volume: element("#sz-volume"),
  empty: element("#sz-empty"),
};
const heightInput = element<HTMLInputElement>("#sz-height");
let heightCm = savedHeight();
heightInput.value = String(heightCm);
const compareLine = element("#sz-cmp");
const overButton = element("#sz-over-open");
const stickPicker = element<HTMLSelectElement>("#sz-stick");
let sticks = yardsticks(THINGS, heightCm);
/** The chosen yardstick's key, or «nearest» for the closest one to each thing. */
let stickKey = "nearest";
stickPicker.innerHTML = [
  `<option value="nearest">${tr("Nærmeste kjente", "Nearest familiar")}</option>`,
  ...sticks.map((s) => `<option value="${s.key}">${s.name}</option>`),
].join("");
const stickFor = (thing: Thing): Yardstick =>
  stickKey === "nearest"
    ? nearestStick(thing, sticks)
    : (sticks.find((s) => s.key === stickKey) ?? sticks[0]);
const widthLabel = element("#sz-width");

const labels = element<HTMLCanvasElement>("#sz-labels");
const ctx = labels.getContext("2d") as CanvasRenderingContext2D;
const scene = new SizesScene(canvas, THINGS);
const gridLabel = element("#sz-grid");

let width = 0;
let height = 0;
let pixelRatio = 1;
function resize(): void {
  pixelRatio = Math.min(devicePixelRatio || 1, 2);
  width = innerWidth;
  height = innerHeight;
  labels.width = width * pixelRatio;
  labels.height = height * pixelRatio;
  scene.resize(width, height, pixelRatio);
}

// ---------- drawing ----------
const ANCHOR = 56; // px from the left edge of the screen to the anchor
const NAME_FONT = "600 13px Inter, system-ui, sans-serif";
const SIZE_FONT = "11px JetBrains Mono, ui-monospace, monospace";

interface Shown {
  thing: Thing;
  cx: number;
  cy: number;
  r: number;
}
let hits: Shown[] = [];

/** Names over the things, largest first; a label that would overlap one already placed is left
    out. */
function drawLabels(shown: Shown[], cy: number): void {
  ctx.textAlign = "center";
  const placed: { x: number; top: number; half: number }[] = [];
  for (const { thing, cx, r } of [...shown].sort((a, b) => b.r - a.r)) {
    const x = Math.max(90, Math.min(width - inset - 90, cx));
    const top = cy - Math.min(r, height * 0.36) - 14;
    const compared = compareLabel(thing, stickFor(thing));
    ctx.font = SIZE_FONT;
    const compareWidth = ctx.measureText(compared).width;
    ctx.font = NAME_FONT;
    const half = Math.max(ctx.measureText(thing.name).width, compareWidth, 90) / 2 + 6;
    if (placed.some((p) => Math.abs(x - p.x) < half + p.half && Math.abs(top - p.top) < 48))
      continue;
    placed.push({ x, top, half });
    ctx.fillStyle = "#f0fbff";
    ctx.fillText(thing.name, x, top - 28);
    ctx.font = SIZE_FONT;
    ctx.fillStyle = "#9fb3c8";
    ctx.fillText(sizeLabel(thing), x, top - 14);
    ctx.fillStyle = "#fcd34d";
    ctx.fillText(compared, x, top);
  }
}

let shownGrid = 0;
function draw(zoom: number, time: number): void {
  const pxPerMetre = (width - ANCHOR - inset) / 10 ** zoom;
  const cy = height * 0.52;
  const grid = gridStep(pxPerMetre);
  scene.render(time, { zoom, pxPerMetre, anchor: ANCHOR, rowY: cy, width, height, grid });
  if (grid.metres !== shownGrid) {
    shownGrid = grid.metres;
    gridLabel.textContent = tr(
      `Hver rute: ${sizeText(grid.metres)}`,
      `Each square: ${sizeText(grid.metres)}`,
    );
  }
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const labelled: Shown[] = [];
  for (const thing of THINGS) {
    const r = (thing.size / 2) * pxPerMetre;
    const cx = ANCHOR + (thing.left + thing.size / 2) * pxPerMetre;
    if (r > 4 && cx - r < width + 40 && cx + r > -40) labelled.push({ thing, cx, cy, r });
  }
  drawLabels(labelled, cy);
  hits = labelled;
}

// ---------- state ----------
/** The zoom and the journey start down at the Planck length. */
const startZoom = () => ZOOM.focusOn(0);

let zoom = startZoom();
let target = zoom;
let playing = false;
let focus = -1;
let last = performance.now();

function nearest(z: number): number {
  let best = 0;
  THINGS.forEach((_, i) => {
    if (Math.abs(ZOOM.focusOn(i) - z) < Math.abs(ZOOM.focusOn(best) - z)) best = i;
  });
  return best;
}

const lowerArticle = (s: string) => s.replace(/^(En|Den|Det|A|The) /, (m) => m.toLowerCase());

function showCard(i: number): void {
  if (i === focus) return;
  // A bell as each thing comes into view, when the sound is on; not too many when dragging.
  const now = performance.now();
  if (focus >= 0 && now - lastNote > 140) {
    lastNote = now;
    sizeNote(i / (THINGS.length - 1));
  }
  focus = i;
  const thing = THINGS[i];
  info.follow(thing);
  const before = THINGS[i - 1];
  card.kicker.textContent = KIND_LABELS[thing.kind];
  card.name.textContent = thing.name;
  card.size.textContent = sizeLabel(thing);
  card.text.textContent = thing.text;
  card.relation.textContent = !before
    ? ""
    : unsure(thing) || unsure(before)
      ? tr(
          "Størrelsen her eller på den forrige er bare en grense eller et anslag, så å sammenligne dem sier lite.",
          "The size here or of the one before is only a limit or a guess, so comparing them says little.",
        )
      : tr(
          `${timesText(thing.size / before.size)} ganger så stor som ${lowerArticle(before.name)}.`,
          `${timesText(thing.size / before.size)} times the size of ${lowerArticle(before.name)}.`,
        );
  card.how.innerHTML = howText(thing.key);
  overButton.hidden = !canOverlay(thing);
  card.light.innerHTML = lightLine(thing.key, thing.size);
  card.volume.textContent = volumeText(thing, THINGS);
  card.volume.hidden = !card.volume.textContent;
  card.empty.textContent = emptyText(thing);
  card.empty.hidden = !card.empty.textContent;
  card.you.innerHTML = youLine(thing.size, heightCm);
  compareLine.textContent = compareSentence(thing, stickFor(thing));
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.delete("ting");
  hash.set("thing", thing.key);
  history.replaceState(null, "", `#${hash}`);
}

// ---------- the ladder under the slider ----------
const ladder = element("#sz-ladder");
const rungLabel = element("#sz-rung");
/** Where a size sits along the slider, 0 to 1: a thing that size fills about a third of the screen. */
const along = (metres: number) =>
  Math.max(0, Math.min(1, (Math.log10(metres * 3) - ZOOM.min) / (ZOOM.max - ZOOM.min)));
ladder.innerHTML = LADDER.map(
  ([from, to]) =>
    `<i style="left:${(along(from) * 100).toFixed(2)}%;width:${((along(to) - along(from)) * 100).toFixed(2)}%"></i>`,
).join("");
const rungMarks = [...ladder.children];
let rungShown = -1;
function showRung(z: number): void {
  const rung = rungAt(10 ** z / 3);
  if (rung === rungShown) return;
  rungShown = rung;
  rungMarks.forEach((mark, i) => mark.classList.toggle("on", i === rung));
  const [, , no, en] = LADDER[rung];
  rungLabel.textContent = tr(
    `Målestigen: ${no.toLowerCase()}`,
    `Measuring ladder: ${en.toLowerCase()}`,
  );
}

let shownWidth = "";
let lastNote = 0;
/** Pixels on the right the info panel takes; the row of things eases out of its way. */
let inset = 0;

function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    // About 110 seconds from the Planck length to the whole universe.
    target = Math.min(ZOOM.max, target + dt * ((ZOOM.max - startZoom()) / 110));
    if (target >= ZOOM.max) setPlaying(false);
  }
  zoom += (target - zoom) * Math.min(1, dt * 6);
  const wantInset = width > 900 ? info.covers() : 0;
  inset =
    Math.abs(wantInset - inset) < 0.5
      ? wantInset
      : inset + (wantInset - inset) * Math.min(1, dt * 6);
  draw(zoom, now / 1000);
  slider.value = String(Math.round(((zoom - ZOOM.min) / (ZOOM.max - ZOOM.min)) * 1000));
  showCard(nearest(zoom));
  showRung(zoom);
  const across = 10 ** zoom * ((width - inset) / (width - ANCHOR - inset));
  const screen = sizeText(across);
  const widthText = tr(
    `Skjermen er ${screen} bred · lyset bruker ${lightText(across)}`,
    `The screen is ${screen} wide · light takes ${lightText(across)}`,
  );
  if (widthText !== shownWidth) widthLabel.innerHTML = shownWidth = widthText;
  requestAnimationFrame(frame);
}

function goTo(i: number): void {
  setPlaying(false);
  target = ZOOM.focusOn(Math.max(0, Math.min(THINGS.length - 1, i)));
}

function setPlaying(on: boolean): void {
  playing = on;
  if (on && target >= ZOOM.max - 0.01) zoom = target = startZoom();
  playButton.textContent = on
    ? "❚❚ Pause"
    : tr("▶ Fra Plancklengden til universet", "▶ From the Planck length to the universe");
}

// ---------- input ----------
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
    setPlaying(false);
    target = clampZoom(target + e.deltaY * 0.0025);
  },
  { passive: false },
);
let dragFrom: { x: number; y: number } | null = null;
let dragged = false;
canvas.addEventListener("pointerdown", (e) => {
  dragFrom = { x: e.clientX, y: e.clientY };
  dragged = false;
});
addEventListener("pointermove", (e) => {
  if (!dragFrom || !e.buttons) return;
  const dx = e.clientX - dragFrom.x;
  const dy = e.clientY - dragFrom.y;
  if (!dragged && Math.hypot(dx, dy) < 5) return;
  dragged = true;
  canvas.classList.add("dragging");
  scene.turn(dx, dy);
  dragFrom = { x: e.clientX, y: e.clientY };
});
addEventListener("pointerup", () => {
  dragFrom = null;
  canvas.classList.remove("dragging");
});
canvas.addEventListener("click", (e) => {
  if (dragged) return;
  const hit = hits
    .filter((q) => Math.hypot(e.clientX - q.cx, e.clientY - q.cy) <= Math.max(q.r, 8))
    .sort((a, b) => a.r - b.r)[0];
  if (!hit) return;
  goTo(THINGS.indexOf(hit.thing));
  info.open(hit.thing);
});
// A pointer over a thing shows that it can be clicked.
canvas.addEventListener("pointermove", (e) => {
  if (e.buttons) return;
  const over = hits.some((q) => Math.hypot(e.clientX - q.cx, e.clientY - q.cy) <= Math.max(q.r, 8));
  canvas.classList.toggle("over-thing", over);
});
slider.addEventListener("input", () => {
  setPlaying(false);
  target = zoom = ZOOM.min + (Number(slider.value) / 1000) * (ZOOM.max - ZOOM.min);
});
element(".sz-bar").addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLElement>("[data-sz]");
  if (!button) return;
  if (button.dataset.sz === "play") setPlaying(!playing);
  else if (button.dataset.sz === "lengths") lengths.hidden = false;
  else if (button.dataset.sz === "mass") openMass(Math.max(0, focus));
  else if (button.dataset.sz === "scale") openScale();
  else goTo(nearest(target) + (button.dataset.sz === "next" ? 1 : -1));
});
addEventListener("keydown", (e) => {
  const from = e.target as Element;
  if (from.closest?.("input, textarea, select") && from !== slider) return;
  if (e.key === "ArrowRight") goTo(nearest(target) + 1);
  else if (e.key === "ArrowLeft") goTo(nearest(target) - 1);
  else if (e.key === " ") {
    e.preventDefault();
    setPlaying(!playing);
  }
});
heightInput.addEventListener("change", () => {
  heightCm = heightOf(Number(heightInput.value));
  heightInput.value = String(heightCm);
  saveHeight(heightCm);
  card.you.innerHTML = youLine(THINGS[focus].size, heightCm);
  sticks = yardsticks(THINGS, heightCm);
  compareLine.textContent = compareSentence(THINGS[focus], stickFor(THINGS[focus]));
});
stickPicker.addEventListener("change", () => {
  stickKey = stickPicker.value;
  compareLine.textContent = compareSentence(THINGS[focus], stickFor(THINGS[focus]));
});
const openOver = setupOverNorway();
const openMass = setupMassChart(THINGS, goTo);
const openScale = setupScale(THINGS, goTo);
const openOwn = setupOwn();
element("#sz-info-open").addEventListener("click", () => info.open(THINGS[focus]));
element("#sz-own-open").addEventListener("click", openOwn);
overButton.addEventListener("click", () => openOver(THINGS[focus]));
const lengths = element("#lengths");
element("#lengths-body").innerHTML = lengthsHtml();
lengths.addEventListener("click", (e) => {
  const from = e.target as Element;
  const unit = from.closest<HTMLElement>("[data-metres]");
  if (unit) {
    // Zoom so the screen spans about five of it.
    setPlaying(false);
    target = Math.max(ZOOM.min, Math.min(ZOOM.max, Math.log10(Number(unit.dataset.metres) * 5)));
  }
  if (unit || from === lengths || from.closest("[data-close]")) lengths.hidden = true;
});
const about = element("#about");
element("#open-about").addEventListener("click", () => {
  about.hidden = false;
});
about.addEventListener("click", (e) => {
  const from = e.target as Element;
  if (from === about || from.closest("[data-close]")) about.hidden = true;
});
addEventListener("resize", resize);

// ---------- start ----------
resize();
arrival(LEVEL);
setupNav(LEVEL);
const hash = new URLSearchParams(location.hash.slice(1));
const wanted = hash.get("thing") ?? hash.get("ting") ?? "";
const wantedIndex = THINGS.findIndex((t) => t.key === (LEGACY_THING_KEYS[wanted] ?? wanted));
zoom = target = wantedIndex >= 0 ? ZOOM.focusOn(wantedIndex) : startZoom();
requestAnimationFrame(frame);
warpReady();
declare global {
  interface Window {
    __sizes?: unknown;
  }
}
window.__sizes = { THINGS, focusOn: ZOOM.focusOn, goTo };
