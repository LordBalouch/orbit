/* ORBIT level 4: «Vognhjulgalaksen». A small galaxy falls straight through the middle of a disc
   galaxy, like the one that made the Cartwheel in Sculptor, 500 million light-years away. The disc
   is 4,000 stars on circular orbits in a fixed logarithmic potential (200 km/s, 1 kpc core), seen
   face on. The intruder, 25 billion suns softened over 1.5 kpc, comes up the axis at about
   390 km/s and crosses the disc at 100 million years, a little off the middle if the slider says
   so. Its pull drags every star inwards for a moment; they all swing back out on their own
   epicycles, and since the inner ones swing faster, a ring of piled-up stars runs outwards like a
   ripple in a pond, then a second. Stars in a 30 × 30 cell where the crowd has grown 60 % over
   the start are drawn blue: there the gas would be squeezed into new stars. Units: kpc, million
   years, leapfrog steps of one million years. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const V2 = 0.2045 ** 2; // (kpc per million years)², 200 km/s
const CORE2 = 1;
const G = 4.498e-12; // kpc³ per sun per million years²
const INTRUDER_GM = G * 2.5e10;
const SOFT2 = 1.5 ** 2;
const SPEED = 0.4; // kpc per million years, about 390 km/s
const START_Z = -40;
export const IMPACT = -START_Z / SPEED;
const WHEEL_END = 500;
const N = 4000;
const VIEW = 20; // kpc from the middle to the edge
const CELLS = 30;

interface Wheel {
  t: number;
  offset: number;
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  start: Uint16Array;
}

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const cellOf = (x: number, y: number): number => {
  const i = Math.floor(((x + VIEW) / (2 * VIEW)) * CELLS);
  const j = Math.floor(((y + VIEW) / (2 * VIEW)) * CELLS);
  return i < 0 || j < 0 || i >= CELLS || j >= CELLS ? -1 : j * CELLS + i;
};

function crowd(w: Wheel): Uint16Array {
  const counts = new Uint16Array(CELLS * CELLS);
  for (let k = 0; k < N; k++) {
    const c = cellOf(w.x[k], w.y[k]);
    if (c >= 0) counts[c] += 1;
  }
  return counts;
}

/** A calm disc, and an intruder that will hit `offset` kpc from the middle. */
export function makeWheel(offset: number): Wheel {
  const rnd = random(777);
  const w: Wheel = {
    t: 0,
    offset,
    x: new Float64Array(N),
    y: new Float64Array(N),
    vx: new Float64Array(N),
    vy: new Float64Array(N),
    start: new Uint16Array(0),
  };
  for (let k = 0; k < N; k++) {
    const r = 0.8 + 15 * rnd() ** 0.8;
    const a = rnd() * Math.PI * 2;
    const v = Math.sqrt((V2 * r * r) / (r * r + CORE2)) + (rnd() - 0.5) * 0.01;
    w.x[k] = r * Math.cos(a);
    w.y[k] = r * Math.sin(a);
    w.vx[k] = -v * Math.sin(a);
    w.vy[k] = v * Math.cos(a);
  }
  w.start = crowd(w);
  return w;
}

/** Height of the intruder over the disc at time t, kpc. */
export const intruderZ = (t: number): number => START_Z + SPEED * t;

function kick(w: Wheel, dt: number): void {
  const z2 = intruderZ(w.t) ** 2;
  for (let k = 0; k < N; k++) {
    const x = w.x[k];
    const y = w.y[k];
    const halo = V2 / (x * x + y * y + CORE2);
    const dx = x - w.offset;
    const d2 = dx * dx + y * y + z2 + SOFT2;
    const pull = INTRUDER_GM / (d2 * Math.sqrt(d2));
    w.vx[k] -= (halo * x + pull * dx) * dt;
    w.vy[k] -= (halo * y + pull * y) * dt;
  }
}

/** One million years, drift–kick–drift. */
export function stepWheel(w: Wheel): void {
  for (let k = 0; k < N; k++) {
    w.x[k] += w.vx[k] * 0.5;
    w.y[k] += w.vy[k] * 0.5;
  }
  w.t += 0.5;
  kick(w, 1);
  for (let k = 0; k < N; k++) {
    w.x[k] += w.vx[k] * 0.5;
    w.y[k] += w.vy[k] * 0.5;
  }
  w.t += 0.5;
}

export const wheelDone = (w: Wheel): boolean => w.t >= WHEEL_END;

const isSqueezed = (w: Wheel, counts: Uint16Array, k: number): boolean => {
  const cell = cellOf(w.x[k], w.y[k]);
  return cell >= 0 && counts[cell] > 1.6 * Math.max(w.start[cell], 10);
};

/** Share of the stars where the crowd has grown 60 % or more: the blue ones. */
export function squeezedShare(w: Wheel): number {
  const counts = crowd(w);
  let n = 0;
  for (let k = 0; k < N; k++) if (isSqueezed(w, counts, k)) n += 1;
  return n / N;
}

/** Draw the disc face on, with the squeezed parts blue. */
export function paintWheel(ctx: CanvasRenderingContext2D, w: Wheel, size: number): void {
  const c = size / 2;
  const k = c / VIEW;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  const counts = crowd(w);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < N; i++) {
    const squeezed = isSqueezed(w, counts, i);
    ctx.fillStyle = squeezed ? "rgba(147,197,253,0.95)" : "rgba(253,200,140,0.55)";
    ctx.fillRect(c + w.x[i] * k - 1, c - w.y[i] * k - 1, squeezed ? 2.4 : 2, squeezed ? 2.4 : 2);
  }
  ctx.globalCompositeOperation = "source-over";
  const z = intruderZ(w.t);
  if (Math.abs(z) < 60) {
    const near = 1 - Math.abs(z) / 60;
    ctx.beginPath();
    ctx.arc(c + w.offset * k, c, 3 + 9 * near, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(250,204,21,${(0.25 + 0.6 * near).toFixed(2)})`;
    ctx.fill();
  }
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.8)";
  ctx.textAlign = "left";
  ctx.fillText(tr("50 000 lysår", "50,000 light-years"), 10, size - 10);
  ctx.fillRect(10, size - 26, (50 / 3.262) * k, 2);
}

/** The numbers under the picture. */
export function wheelOut(w: Wheel): string {
  const since = w.t - IMPACT;
  const when =
    since < 0
      ? `${tr("treffer om", "hits in")} ${fmt.format(-since)} ${tr("millioner år", "million years")}`
      : `${fmt.format(since)} ${tr("millioner år siden", "million years ago")}`;
  return `<table class="travel">
    <tr><td>${tr("Kollisjonen", "The crash")}</td><td>${when}</td></tr>
    <tr><td>${tr("Stjerner i de blå ringene", "Stars in the blue rings")}</td><td>${fmt.format(squeezedShare(w) * 100)} %</td></tr></table>`;
}

/** The box. */
export function wheelHtml(w: Wheel, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Vognhjulgalaksen", "The Cartwheel Galaxy")}</div>
    <p class="muted">${tr(
      "Skyt en liten galakse rett gjennom en spiralgalakse. Tyngdekraften drar alle stjernene innover et øyeblikk, så svinger de ut igjen, og en ring løper utover som en bølge i et vann. Blått er der stjernene presses sammen og nye stjerner ville blitt født.",
      "Fire a small galaxy straight through a spiral galaxy. Gravity pulls every star inwards for a moment, then they swing out again, and a ring runs outwards like a ripple in a pond. Blue is where the stars are squeezed and new stars would be born.",
    )}</p>
    <canvas class="web-sim wheel-sim" width="300" height="300"></canvas>
    <label class="roche-slider"><span>${tr("Treffpunkt fra midten", "Hit from the middle")}</span><input type="range" min="0" max="6" step="0.5" value="${w.offset}" data-wheel/></label>
    <div class="row"><button type="button" class="btn" data-act="wheel-play">${playing ? "❚❚" : "▶"}</button><button type="button" class="btn ghost" data-act="wheel-reset">${tr("Start på nytt", "Start again")}</button></div>
    <div data-wheel-out>${wheelOut(w)}</div>
    <p class="note">${tr(
      "Vognhjulgalaksen i Billedhuggeren, 500 millioner lysår unna, ble truffet på denne måten for rundt 400 millioner år siden. Ringen er rundt 150 000 lysår på tvers, og James Webb viste i 2022 en indre og en ytre ring, som i modellen. Treffer den litt på siden, blir ringen skjev.",
      "The Cartwheel Galaxy in Sculptor, 500 million light-years away, was hit like this about 400 million years ago. The ring is about 150,000 light-years across, and James Webb showed an inner and an outer ring in 2022, as in the model. Hit a little off the middle, and the ring comes out lopsided.",
    )}</p>`;
}
