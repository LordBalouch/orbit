/* ORBIT level 4: «Kollider to galakser selv». The experiment of Alar and Juri Toomre (1972): two
   galaxies as point masses, each with a disk of stars that feel the pull of both but do not pull
   themselves, sent past each other on a parabola. When the disks spin the same way as the
   galaxies swing round each other, the tides throw out long tails, as in the Antennae and the
   Mice. When they spin the other way, almost nothing happens. Units: G = 1, a galaxy weighs 1
   (10¹¹ suns), a length of 1 is 10 kpc, so a time of 1 is about 47 million years. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const SOFT = 0.03 * 0.03; // softening², so a star right on a core does not fly off to infinity
const RINGS = 11;
const INNER = 0.12;
const EDGE = 0.5; // the disk's edge
const START = 4; // the starting distance between the two galaxies
const AFTER = 2.2; // stop about 100 million years after the closest pass, while the tails are clear
const STEP = 0.01;
const MYR_PER_UNIT = 47;
const LY_PER_UNIT = 32616; // 10 kpc
const PERI_MIN = 0.4;
const PERI_MAX = 2;
export const TOOMRE_START = 0.7;

interface Core {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Toomre {
  peri: number;
  prograde: boolean;
  t: number;
  cores: [Core, Core];
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  /** Which galaxy each star started in. */
  home: Uint8Array;
  /** The time of the closest pass, once it has happened. */
  closest: number;
  gap: number;
}

/** The disk: rings with more stars further out, a fixed pattern so a run is always the same. */
function diskPoints(): { r: number; a: number }[] {
  const points: { r: number; a: number }[] = [];
  for (let k = 0; k < RINGS; k++) {
    const r = INNER + ((EDGE - INNER) * k) / (RINGS - 1);
    const n = Math.round(20 + 64 * (r / EDGE));
    for (let j = 0; j < n; j++) points.push({ r, a: (2 * Math.PI * (j + 0.5 * (k % 2))) / n });
  }
  return points;
}

/** Circular speed at R round a softened point of mass 1. */
const circular = (r: number): number => Math.sqrt((r * r) / Math.pow(r * r + SOFT, 1.5));

/** Two galaxies 4 units apart on a parabola that comes within PERI of each other. */
export function makeToomre(peri: number, prograde: boolean): Toomre {
  // The parabola of the one round the other, mass 2 in all: r = 2q / (1 + cos θ).
  const mass = 2;
  const h = Math.sqrt(mass * 2 * peri);
  const theta = -Math.acos((2 * peri) / START - 1);
  const rx = START * Math.cos(theta);
  const ry = START * Math.sin(theta);
  const vr = (mass / h) * Math.sin(theta);
  const vt = h / START;
  const vx = vr * Math.cos(theta) - vt * Math.sin(theta);
  const vy = vr * Math.sin(theta) + vt * Math.cos(theta);
  const cores: [Core, Core] = [
    { x: -rx / 2, y: -ry / 2, vx: -vx / 2, vy: -vy / 2 },
    { x: rx / 2, y: ry / 2, vx: vx / 2, vy: vy / 2 },
  ];
  const disk = diskPoints();
  const n = disk.length * 2;
  const sim: Toomre = {
    peri,
    prograde,
    t: 0,
    cores,
    x: new Float64Array(n),
    y: new Float64Array(n),
    vx: new Float64Array(n),
    vy: new Float64Array(n),
    home: new Uint8Array(n),
    closest: -1,
    gap: START,
  };
  // The orbit goes anticlockwise, so anticlockwise disks go the same way.
  const spin = prograde ? 1 : -1;
  cores.forEach((c, g) => {
    disk.forEach((p, j) => {
      const i = g * disk.length + j;
      const v = circular(p.r) * spin;
      sim.x[i] = c.x + p.r * Math.cos(p.a);
      sim.y[i] = c.y + p.r * Math.sin(p.a);
      sim.vx[i] = c.vx - v * Math.sin(p.a);
      sim.vy[i] = c.vy + v * Math.cos(p.a);
      sim.home[i] = g;
    });
  });
  return sim;
}

/** The pull at (x, y) from both cores. */
function pull(s: Toomre, x: number, y: number, skip: number): [number, number] {
  let ax = 0;
  let ay = 0;
  for (let g = 0; g < 2; g++) {
    if (g === skip) continue;
    const dx = s.cores[g].x - x;
    const dy = s.cores[g].y - y;
    const f = 1 / Math.pow(dx * dx + dy * dy + SOFT, 1.5);
    ax += dx * f;
    ay += dy * f;
  }
  return [ax, ay];
}

function kick(s: Toomre, h: number) {
  for (let g = 0; g < 2; g++) {
    const c = s.cores[g];
    const [ax, ay] = pull(s, c.x, c.y, g);
    c.vx += ax * h;
    c.vy += ay * h;
  }
  for (let i = 0; i < s.x.length; i++) {
    const [ax, ay] = pull(s, s.x[i], s.y[i], -1);
    s.vx[i] += ax * h;
    s.vy[i] += ay * h;
  }
}

/** One leapfrog step. */
export function stepToomre(s: Toomre): void {
  kick(s, STEP / 2);
  for (const c of s.cores) {
    c.x += c.vx * STEP;
    c.y += c.vy * STEP;
  }
  for (let i = 0; i < s.x.length; i++) {
    s.x[i] += s.vx[i] * STEP;
    s.y[i] += s.vy[i] * STEP;
  }
  kick(s, STEP / 2);
  s.t += STEP;
  const gap = Math.hypot(s.cores[1].x - s.cores[0].x, s.cores[1].y - s.cores[0].y);
  if (gap < s.gap) s.gap = gap;
  else if (s.closest < 0) s.closest = s.t;
}

export const toomreDone = (s: Toomre): boolean => s.closest >= 0 && s.t >= s.closest + AFTER;

/** The share of stars more than twice the disk's size from both galaxies: the tails. */
export function tailShare(s: Toomre): number {
  let out = 0;
  for (let i = 0; i < s.x.length; i++) {
    const near = s.cores.some((c) => Math.hypot(s.x[i] - c.x, s.y[i] - c.y) < 2 * EDGE);
    if (!near) out++;
  }
  return out / s.x.length;
}

export function paintToomre(ctx: CanvasRenderingContext2D, s: Toomre, size: number): void {
  // The camera zooms in for the close pass and out again as the tails grow.
  const gap = Math.hypot(s.cores[1].x - s.cores[0].x, s.cores[1].y - s.cores[0].y);
  const scale = size / Math.min(Math.max(gap * 2 + 2.5, 4.5), 12);
  const px = (v: number) => size / 2 + v * scale;
  const py = (v: number) => size / 2 - v * scale;
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  const colours = ["rgba(125,211,252,0.8)", "rgba(251,191,36,0.8)"];
  for (let i = 0; i < s.x.length; i++) {
    ctx.fillStyle = colours[s.home[i]];
    ctx.fillRect(px(s.x[i]) - 0.7, py(s.y[i]) - 0.7, 1.4, 1.4);
  }
  ctx.fillStyle = "#fff";
  for (const c of s.cores) {
    ctx.beginPath();
    ctx.arc(px(c.x), py(c.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export const periOf = (slider: number): number =>
  PERI_MIN + ((PERI_MAX - PERI_MIN) * slider) / 1000;
const sliderOfPeri = (peri: number): number =>
  Math.round(((peri - PERI_MIN) / (PERI_MAX - PERI_MIN)) * 1000);

/** The table under the picture. */
export function toomreOut(s: Toomre): string {
  const tails = Math.round(tailShare(s) * 100);
  const since =
    s.closest < 0
      ? tr("Ikke ennå", "Not yet")
      : `${fmt.format((s.t - s.closest) * MYR_PER_UNIT)} ${tr("millioner år siden", "million years ago")}`;
  const verdict = !toomreDone(s)
    ? ""
    : `<p class="note">${
        tails >= 5
          ? tr(
              "Lange haler: stjernene som gikk samme vei som den andre galaksen, ble slengt ut. Slik ser Antennene og Musene ut.",
              "Long tails: the stars that went the same way as the other galaxy were flung out. That is how the Antennae and the Mice look.",
            )
          : tr(
              "Nesten ingen haler. Prøv en nærmere passering, eller skiver som snurrer samme vei som banen.",
              "Almost no tails. Try a closer pass, or disks that spin the same way as the orbit.",
            )
      }</p>`;
  return `<table class="travel">
    <tr><td>${tr("Nærmeste avstand", "Closest distance")}</td><td>${fmt.format(Math.round((s.peri * LY_PER_UNIT) / 1000) * 1000)} ${tr("lysår", "light years")}</td></tr>
    <tr><td>${tr("Tid", "Time")}</td><td>${fmt.format(s.t * MYR_PER_UNIT)} ${tr("millioner år", "million years")}</td></tr>
    <tr><td>${tr("Nærmeste passering", "Closest pass")}</td><td>${since}</td></tr>
    <tr><td>${tr("Stjerner i halene", "Stars in the tails")}</td><td>${tails} %</td></tr></table>${verdict}`;
}

/** The box. */
export function toomreHtml(s: Toomre, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Kollider to galakser selv", "Collide two galaxies yourself")}</div>
    <p class="muted">${tr(
      "I 1972 regnet brødrene Toomre ut hva som skjer når to galakser suser forbi hverandre. Stjernene krasjer aldri, men tidevannet fra den andre galaksen kan slenge dem ut i lange haler. Velg hvor nær de kommer, og hvilken vei skivene snurrer.",
      "In 1972 the Toomre brothers worked out what happens when two galaxies rush past each other. The stars never crash, but the tide from the other galaxy can fling them out in long tails. Choose how close they come, and which way the disks spin.",
    )}</p>
    <canvas class="web-sim toomre-sim" width="300" height="300"></canvas>
    <label class="roche-slider"><span>${tr("Nærmeste avstand", "Closest distance")}</span><input type="range" min="0" max="1000" step="1" data-toomre value="${sliderOfPeri(s.peri)}"/></label>
    <div class="row life-presets">
      <button type="button" class="btn" data-act="toomre-play">${playing ? "❚❚" : "▶"}</button>
      <button type="button" class="btn ghost" data-act="toomre-spin" data-pro="1" aria-pressed="${s.prograde}">${tr("Samme vei som banen", "Same way as the orbit")}</button>
      <button type="button" class="btn ghost" data-act="toomre-spin" data-pro="0" aria-pressed="${!s.prograde}">${tr("Motsatt vei", "The other way")}</button>
    </div>
    <div data-toomre-out>${toomreOut(s)}</div>
    <p class="note">${tr(
      "Som hos Toomre: hver galakse er et punkt med en skive av stjerner rundt, i 2D. Stjernene kjenner tyngden fra begge galaksene, men ikke fra hverandre. Ekte galakser har mørk materie rundt seg og smelter sammen etter noen runder.",
      "As in Toomre: each galaxy is a point with a disk of stars round it, in 2D. The stars feel the pull of both galaxies, but not of each other. Real galaxies have dark matter round them and merge after a few rounds.",
    )}</p>`;
}
