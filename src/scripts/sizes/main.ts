/* ORBIT, theme: sizes. The page: the row of things drawn at the zoom, a card for the one in
   focus, and a slider, buttons and keys to move along. The things and the layout are in
   things.ts. */

import { arrival, setupNav, warpReady } from "../shared/warp.ts";
import { EN, tr } from "../shared/language.ts";
import {
  KIND_LABELS,
  LEGACY_THING_KEYS,
  layOut,
  sizeText,
  timesText,
  zoomRange,
  type Thing,
} from "./things.ts";
import { heightOf, saveHeight, savedHeight, youLine } from "./you.ts";

const LEVEL = 8;
const THINGS = layOut(EN);
const ZOOM = zoomRange(THINGS);
const clampZoom = (z: number) => Math.max(ZOOM.min, Math.min(ZOOM.max, z));

function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
const canvas = element<HTMLCanvasElement>("#gl");
const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
const slider = element<HTMLInputElement>("#sz-zoom");
const playButton = element("[data-sz=play]");
const card = {
  kicker: element("#sz-kicker"),
  name: element("#sz-name"),
  size: element("#sz-size"),
  text: element("#sz-text"),
  relation: element("#sz-rel"),
  you: element("#sz-you"),
};
const heightInput = element<HTMLInputElement>("#sz-height");
let heightCm = savedHeight();
heightInput.value = String(heightCm);
const widthLabel = element("#sz-width");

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

// ---------- colours ----------
const rgb = (hex: string) => [1, 3, 5].map((q) => Number.parseInt(hex.slice(q, q + 2), 16));
const withAlpha = (hex: string, alpha: number) => `rgba(${rgb(hex).join(",")},${alpha})`;
const shade = (hex: string, factor: number) =>
  `rgb(${rgb(hex)
    .map((v) => Math.min(255, Math.round(v * factor)))
    .join(",")})`;

// ---------- shapes ----------
function disc(x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundedBox(x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.fill();
}

/** A lumpy outline for each rock, the same every frame. */
const outlines = new Map<string, number[]>();
function outlineOf(thing: Thing): number[] {
  let outline = outlines.get(thing.key);
  if (!outline) {
    let s = [...thing.key].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
    const random = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    outline = Array.from({ length: 18 }, () => 0.82 + random() * 0.18);
    outlines.set(thing.key, outline);
  }
  return outline;
}

function litBall(thing: Thing, cx: number, cy: number, r: number): void {
  const gradient = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  gradient.addColorStop(0, shade(thing.color, 1.35));
  gradient.addColorStop(0.7, thing.color);
  gradient.addColorStop(1, shade(thing.color, 0.35));
  ctx.fillStyle = gradient;
  disc(cx, cy, r);
}

function rock(thing: Thing, cx: number, cy: number, r: number): void {
  const outline = outlineOf(thing);
  const gradient = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  gradient.addColorStop(0, shade(thing.color, 1.3));
  gradient.addColorStop(1, shade(thing.color, 0.4));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  outline.forEach((f, q) => {
    const angle = (q / outline.length) * Math.PI * 2;
    ctx.lineTo(cx + Math.cos(angle) * r * f, cy + Math.sin(angle) * r * f * 0.88);
  });
  ctx.closePath();
  ctx.fill();
}

function star(thing: Thing, cx: number, cy: number, r: number): void {
  const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.8);
  halo.addColorStop(0, withAlpha(thing.color, 0.55));
  halo.addColorStop(1, withAlpha(thing.color, 0));
  ctx.fillStyle = halo;
  disc(cx, cy, r * 1.8);
  const body = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.6, shade(thing.color, 1.15));
  body.addColorStop(1, thing.color);
  ctx.fillStyle = body;
  disc(cx, cy, r);
}

function blackHole(_: Thing, cx: number, cy: number, r: number): void {
  const glow = ctx.createRadialGradient(cx, cy, r, cx, cy, r * 2.8);
  glow.addColorStop(0, "rgba(253,186,116,0.9)");
  glow.addColorStop(0.25, "rgba(251,146,60,0.45)");
  glow.addColorStop(1, "rgba(251,146,60,0)");
  ctx.fillStyle = glow;
  disc(cx, cy, r * 2.8);
  ctx.fillStyle = "#000";
  disc(cx, cy, r);
}

function galaxy(thing: Thing, cx: number, cy: number, r: number): void {
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);
  ctx.scale(1, 0.38);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  gradient.addColorStop(0, "rgba(255,250,240,0.95)");
  gradient.addColorStop(0.12, withAlpha(thing.color, 0.75));
  gradient.addColorStop(0.6, withAlpha(thing.color, 0.25));
  gradient.addColorStop(1, withAlpha(thing.color, 0));
  ctx.fillStyle = gradient;
  disc(0, 0, r);
}

function region(thing: Thing, cx: number, cy: number, r: number): void {
  ctx.strokeStyle = withAlpha(thing.color, 0.7);
  ctx.fillStyle = withAlpha(thing.color, 0.04);
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.2;
  disc(cx, cy, r);
  ctx.stroke();
}

function person(thing: Thing, cx: number, cy: number, r: number): void {
  const h = r * 2;
  ctx.fillStyle = thing.color;
  disc(cx, cy - h * 0.42, h * 0.08);
  roundedBox(cx - h * 0.11, cy - h * 0.32, h * 0.22, h * 0.4, h * 0.06);
  roundedBox(cx - h * 0.1, cy + h * 0.06, h * 0.08, h * 0.44, h * 0.03);
  roundedBox(cx + h * 0.02, cy + h * 0.06, h * 0.08, h * 0.44, h * 0.03);
}

function spaceStation(_: Thing, cx: number, cy: number, r: number): void {
  const s = r * 2;
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(cx - s / 2, cy - s * 0.012, s, s * 0.024);
  ctx.fillStyle = "#b45309";
  for (const f of [-0.46, -0.32, 0.2, 0.34])
    ctx.fillRect(cx + f * s, cy - s * 0.17, s * 0.12, s * 0.34);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(cx - s * 0.12, cy - s * 0.035, s * 0.24, s * 0.07);
}

function rocket(thing: Thing, cx: number, cy: number, r: number): void {
  const h = r * 2;
  const w = h / 13;
  ctx.fillStyle = thing.color;
  roundedBox(cx - w / 2, cy - h / 2 + w, w, h - w, w * 0.2);
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2 + w);
  ctx.quadraticCurveTo(cx, cy - h / 2 - w * 0.4, cx + w / 2, cy - h / 2 + w);
  ctx.fill();
}

const SHAPES: Record<Thing["kind"], (thing: Thing, cx: number, cy: number, r: number) => void> = {
  planet: litBall,
  rock,
  star,
  neutron: star,
  bh: blackHole,
  galaxy,
  region,
  human: person,
  iss: spaceStation,
  rocket,
};

// ---------- drawing ----------
/** Background stars: decoration, fixed on the screen. */
const STARS = Array.from({ length: 260 }, (_, k) => ({
  x: ((k * 7919) % 1000) / 1000,
  y: ((k * 104729) % 997) / 997,
  alpha: 0.2 + ((k * 31) % 7) / 10,
}));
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
    const x = Math.max(90, Math.min(width - 90, cx));
    const top = cy - Math.min(r, height * 0.4) - 14;
    ctx.font = NAME_FONT;
    const half = Math.max(ctx.measureText(thing.name).width, 90) / 2 + 6;
    if (placed.some((p) => Math.abs(x - p.x) < half + p.half && Math.abs(top - p.top) < 34))
      continue;
    placed.push({ x, top, half });
    ctx.fillStyle = "#f0fbff";
    ctx.fillText(thing.name, x, top - 14);
    ctx.font = SIZE_FONT;
    ctx.fillStyle = "#9fb3c8";
    ctx.fillText(sizeText(thing.size), x, top);
  }
}

function draw(zoom: number): void {
  const pxPerMetre = (width - ANCHOR) / 10 ** zoom;
  const cy = height * 0.52;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#cbd5e1";
  for (const s of STARS) {
    ctx.globalAlpha = s.alpha * 0.5;
    ctx.fillRect(s.x * width, s.y * height, 1, 1);
  }
  ctx.globalAlpha = 1;
  const labelled: Shown[] = [];
  for (const thing of THINGS) {
    const r = (thing.size / 2) * pxPerMetre;
    const cx = ANCHOR + (thing.left + thing.size / 2) * pxPerMetre;
    if (r < 0.4 || cx - r > width + 40 || cx + r < -40) continue;
    ctx.save();
    SHAPES[thing.kind](thing, cx, cy, Math.max(r, 0.6));
    ctx.restore();
    if (r > 4) labelled.push({ thing, cx, cy, r });
  }
  drawLabels(labelled, cy);
  hits = labelled;
}

// ---------- state ----------
let zoom = ZOOM.focusOn(1);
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
  focus = i;
  const thing = THINGS[i];
  const before = THINGS[i - 1];
  card.kicker.textContent = KIND_LABELS[thing.kind];
  card.name.textContent = thing.name;
  card.size.textContent = sizeText(thing.size);
  card.text.textContent = thing.text;
  card.relation.textContent = before
    ? tr(
        `${timesText(thing.size / before.size)} ganger så stor som ${lowerArticle(before.name)}.`,
        `${timesText(thing.size / before.size)} times the size of ${lowerArticle(before.name)}.`,
      )
    : "";
  card.you.innerHTML = youLine(thing.size, heightCm);
  const hash = new URLSearchParams(location.hash.slice(1));
  hash.delete("ting");
  hash.set("thing", thing.key);
  history.replaceState(null, "", `#${hash}`);
}

function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (playing) {
    target = Math.min(ZOOM.max, target + dt * ((ZOOM.max - ZOOM.min) / 70));
    if (target >= ZOOM.max) setPlaying(false);
  }
  zoom += (target - zoom) * Math.min(1, dt * 6);
  draw(zoom);
  slider.value = String(Math.round(((zoom - ZOOM.min) / (ZOOM.max - ZOOM.min)) * 1000));
  showCard(nearest(zoom));
  const screen = sizeText(10 ** zoom * (width / (width - ANCHOR)));
  widthLabel.textContent = tr(`Skjermen er ${screen} bred`, `The screen is ${screen} wide`);
  requestAnimationFrame(frame);
}

function goTo(i: number): void {
  setPlaying(false);
  target = ZOOM.focusOn(Math.max(0, Math.min(THINGS.length - 1, i)));
}

function setPlaying(on: boolean): void {
  playing = on;
  if (on && target >= ZOOM.max - 0.01) zoom = target = ZOOM.min;
  playButton.textContent = on
    ? "❚❚ Pause"
    : tr("▶ Fra et menneske til universet", "▶ From a person to the universe");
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
canvas.addEventListener("click", (e) => {
  const hit = hits
    .filter((q) => Math.hypot(e.clientX - q.cx, e.clientY - q.cy) <= Math.max(q.r, 8))
    .sort((a, b) => a.r - b.r)[0];
  if (hit) goTo(THINGS.indexOf(hit.thing));
});
slider.addEventListener("input", () => {
  setPlaying(false);
  target = zoom = ZOOM.min + (Number(slider.value) / 1000) * (ZOOM.max - ZOOM.min);
});
element(".sz-bar").addEventListener("click", (e) => {
  const button = (e.target as Element).closest<HTMLElement>("[data-sz]");
  if (!button) return;
  if (button.dataset.sz === "play") setPlaying(!playing);
  else goTo(nearest(target) + (button.dataset.sz === "next" ? 1 : -1));
});
addEventListener("keydown", (e) => {
  const from = e.target as Element;
  if (from.closest?.("input, textarea") && from !== slider) return;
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
if (wantedIndex >= 0) zoom = target = ZOOM.focusOn(wantedIndex);
requestAnimationFrame(frame);
warpReady();
declare global {
  interface Window {
    __sizes?: unknown;
  }
}
window.__sizes = { THINGS, focusOn: ZOOM.focusOn, goTo };
