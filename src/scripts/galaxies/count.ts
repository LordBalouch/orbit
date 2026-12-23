/* ORBIT level 4: «Tell galaksene». How astronomers got from one deep picture to the number of
   galaxies in the universe: count them in a small square, multiply up to the whole picture, and
   multiply again to the whole sky. The picture is drawn, not real: a patch half an arcminute
   across with as many galaxies as the Hubble Ultra Deep Field has (about 900 per square
   arcminute), split into 4 × 4 squares. Click the galaxies in the marked square. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const SIZE = 300;
const GRID = 4;
const PATCH_ARCMIN2 = 0.25;
const PER_ARCMIN2 = 900;
const SKY_ARCMIN2 = 41_253 * 3600;
/** The square to count in: row 1, column 2. */
const TARGET = 1 * GRID + 2;

interface Galaxy {
  x: number;
  y: number;
  r: number;
  tilt: number;
  flat: number;
  hue: number;
}

function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** A made-up deep field, the same for the same seed. */
export function makeField(seed: number): Galaxy[] {
  const r = random(seed);
  const n = Math.round(PER_ARCMIN2 * PATCH_ARCMIN2 * (0.9 + 0.2 * r()));
  return Array.from({ length: n }, () => ({
    x: 4 + r() * (SIZE - 8),
    y: 4 + r() * (SIZE - 8),
    r: 1.6 + 6 * Math.pow(r(), 4),
    tilt: r() * Math.PI,
    flat: 0.35 + 0.65 * r(),
    hue: r(),
  }));
}

const cell = (g: { x: number; y: number }): number =>
  Math.floor(g.y / (SIZE / GRID)) * GRID + Math.floor(g.x / (SIZE / GRID));

/** The galaxies in the marked square. */
export const inTarget = (field: Galaxy[]): number[] =>
  field.flatMap((g, i) => (cell(g) === TARGET ? [i] : []));

/** The galaxy in the marked square under a click, or −1. */
export function hit(field: Galaxy[], x: number, y: number): number {
  let best = -1;
  let bestD = Infinity;
  for (const i of inTarget(field)) {
    const d = Math.hypot(field[i].x - x, field[i].y - y);
    if (d < field[i].r + 5 && d < bestD) {
      best = i;
      bestD = d;
    }
  }
  return best;
}

export function paintField(
  ctx: CanvasRenderingContext2D,
  field: Galaxy[],
  counted: Set<number>,
  reveal: boolean,
): void {
  ctx.fillStyle = "#020308";
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (const g of field) {
    // Far, small ones are redder; near, big ones yellow-white or blue.
    const colour =
      g.r < 2.5
        ? "255,150,110"
        : g.hue < 0.4
          ? "170,200,255"
          : g.hue < 0.8
            ? "255,236,200"
            : "255,190,140";
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, g.r);
    glow.addColorStop(0, `rgba(${colour},0.95)`);
    glow.addColorStop(1, `rgba(${colour},0)`);
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.tilt);
    ctx.scale(1, g.flat);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, g.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const w = SIZE / GRID;
  ctx.strokeStyle = "rgba(148,163,184,0.25)";
  for (let k = 1; k < GRID; k++) {
    ctx.beginPath();
    ctx.moveTo(k * w, 0);
    ctx.lineTo(k * w, SIZE);
    ctx.moveTo(0, k * w);
    ctx.lineTo(SIZE, k * w);
    ctx.stroke();
  }
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.strokeRect((TARGET % GRID) * w + 1, Math.floor(TARGET / GRID) * w + 1, w - 2, w - 2);
  ctx.lineWidth = 1;
  for (const i of inTarget(field)) {
    if (!counted.has(i) && !reveal) continue;
    ctx.strokeStyle = counted.has(i) ? "#5eead4" : "#f87171";
    ctx.beginPath();
    ctx.arc(field[i].x, field[i].y, field[i].r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** From a count in one square to the whole sky. */
export const skyFrom = (count: number): number =>
  count * GRID * GRID * (SKY_ARCMIN2 / PATCH_ARCMIN2);

/** The part that changes as you count. */
export function countOut(counted: number, truth: number, reveal: boolean): string {
  const sky = skyFrom(counted);
  return `<table class="travel">
    <tr><td>${tr("Du har talt", "You have counted")}</td><td>${counted}${reveal ? ` ${tr("av", "of")} ${truth}` : ""}</td></tr>
    <tr><td>${tr("Hele bildet", "The whole picture")}</td><td>${counted} × ${GRID * GRID} = ${fmt.format(counted * GRID * GRID)}</td></tr>
    <tr><td>${tr("Hele himmelen", "The whole sky")}</td><td>${counted ? `${fmt.format(Math.round(sky / 1e9))} ${tr("milliarder", "billion")}` : "–"}</td></tr></table>
    ${reveal ? `<p class="note">${tr("Rødt: de du ikke fant. De minste og rødeste er de fjerneste, og lyset deres har reist i over 12 milliarder år.", "Red: the ones you missed. The smallest and reddest are the furthest, and their light has travelled for over 12 billion years.")}</p>` : ""}`;
}

/** The box. */
export function countHtml(counted: number, truth: number, reveal: boolean): string {
  return `<div class="kicker spaced">${tr("Tell galaksene", "Count the galaxies")}</div>
    <p class="muted">${tr(
      "Slik fant astronomene ut hvor mange galakser det finnes. Klikk på hver galakse i den gule ruta. Så ganger vi opp til hele bildet, og videre til hele himmelen: bildet er bare et halvt bueminutt bredt, en sekstiendedel av fullmånens bredde.",
      "This is how astronomers worked out how many galaxies there are. Click each galaxy in the yellow square. Then we multiply up to the whole picture, and on to the whole sky: the picture is only half an arcminute wide, a sixtieth of the full Moon's width.",
    )}</p>
    <canvas class="web-sim count-sim" width="${SIZE}" height="${SIZE}"></canvas>
    <div class="row life-presets">
      <button type="button" class="btn ghost" data-act="count-reveal">${tr("Vis fasit", "Show the answer")}</button>
      <button type="button" class="btn ghost" data-act="count-new">${tr("Nytt felt", "New field")}</button>
    </div>
    <div data-count-out>${countOut(counted, truth, reveal)}</div>
    <p class="note">${tr("Bildet er tegnet, med like mange galakser per flate som i Hubble Ultra Deep Field.", "The picture is drawn, with as many galaxies per area as the Hubble Ultra Deep Field.")}</p>`;
}
