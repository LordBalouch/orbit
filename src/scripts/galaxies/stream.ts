/* ORBIT level 4: «Stjernestrømmer». The Sagittarius dwarf galaxy goes round the Milky Way on an
   orbit over the poles, from about 60 kpc out to about 16 kpc in, and each time it comes close
   the Milky Way's pull tears stars off it. They spread out along the orbit in front of it and
   behind it, into two long streams that wrap around the whole sky. The Milky Way here has a flat
   rotation curve (220 km/s, a logarithmic potential with a 1 kpc core), the dwarf is a softened
   point of 4·10⁸ suns, and its stars are test particles feeling both. Leapfrog, one step per million
   years, seen from the side, with the Milky Way's disk edge-on. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const V2 = 0.225 ** 2; // (kpc per million years)², 220 km/s
const CORE2 = 1;
const G = 4.498e-12; // kpc³ per sun per million years²
const DWARF_GM = G * 4e8;
const SOFT2 = 0.8 ** 2;
const STARS = 1400;
/** Million years the run lasts. */
export const T_END = 3000;
/** A star counts as torn off once it is this far from the dwarf, kpc. */
const LOOSE = 6;
const VIEW = 75; // kpc from the middle to the edge of the picture
const SUN_X = -8.2;

/** Where the stars are drawn from: the same each time. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function gauss(next: () => number): number {
  return Math.sqrt(-2 * Math.log(next() + 1e-12)) * Math.cos(2 * Math.PI * next());
}

interface Stream {
  t: number;
  /** x, z, vx, vz of the dwarf. */
  dwarf: [number, number, number, number];
  x: Float64Array;
  z: Float64Array;
  vx: Float64Array;
  vz: Float64Array;
  passes: number;
  closing: boolean;
}

export function makeStream(): Stream {
  const next = random(5);
  const dwarf: Stream["dwarf"] = [60, 0, 0, 0.1];
  const x = new Float64Array(STARS);
  const z = new Float64Array(STARS);
  const vx = new Float64Array(STARS);
  const vz = new Float64Array(STARS);
  for (let i = 0; i < STARS; i++) {
    x[i] = dwarf[0] + gauss(next) * 1.5;
    z[i] = dwarf[1] + gauss(next) * 1.5;
    vx[i] = dwarf[2] + gauss(next) * 0.014;
    vz[i] = dwarf[3] + gauss(next) * 0.014;
  }
  return { t: 0, dwarf, x, z, vx, vz, passes: 0, closing: false };
}

/** Pull of the Milky Way at a point. */
function galaxyPull(x: number, z: number): [number, number] {
  const k = -V2 / (x * x + z * z + CORE2);
  return [k * x, k * z];
}

/** One million years forward: drift half a step, feel the pull there, drift the other half. */
export function stepStream(s: Stream): void {
  const d = s.dwarf;
  const mx = d[0] + d[2] / 2;
  const mz = d[1] + d[3] / 2;
  const [ax, az] = galaxyPull(mx, mz);
  d[2] += ax;
  d[3] += az;
  d[0] = mx + d[2] / 2;
  d[1] = mz + d[3] / 2;
  for (let i = 0; i < STARS; i++) {
    const px = s.x[i] + s.vx[i] / 2;
    const pz = s.z[i] + s.vz[i] / 2;
    const [gx, gz] = galaxyPull(px, pz);
    const dx = mx - px;
    const dz = mz - pz;
    const r2 = dx * dx + dz * dz + SOFT2;
    const k = DWARF_GM / (r2 * Math.sqrt(r2));
    s.vx[i] += gx + k * dx;
    s.vz[i] += gz + k * dz;
    s.x[i] = px + s.vx[i] / 2;
    s.z[i] = pz + s.vz[i] / 2;
  }
  const closing = d[0] * d[2] + d[1] * d[3] < 0;
  if (s.closing && !closing) s.passes++;
  s.closing = closing;
  s.t++;
}

export const streamDone = (s: Stream): boolean => s.t >= T_END;

/** Share of the dwarf's stars that have been torn off. */
export function looseShare(s: Stream): number {
  let n = 0;
  for (let i = 0; i < STARS; i++)
    if (Math.hypot(s.x[i] - s.dwarf[0], s.z[i] - s.dwarf[1]) > LOOSE) n++;
  return n / STARS;
}

export function paintStream(ctx: CanvasRenderingContext2D, s: Stream, size: number): void {
  const c = size / 2;
  const k = c / VIEW;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#03060d";
  ctx.fillRect(0, 0, size, size);
  // The Milky Way edge-on: a thin disk 30 kpc across and a bulge.
  const disk = ctx.createLinearGradient(c - 15 * k, 0, c + 15 * k, 0);
  disk.addColorStop(0, "rgba(226,232,240,0)");
  disk.addColorStop(0.5, "rgba(255,236,200,0.95)");
  disk.addColorStop(1, "rgba(226,232,240,0)");
  ctx.fillStyle = disk;
  ctx.fillRect(c - 15 * k, c - 1.5, 30 * k, 3);
  ctx.beginPath();
  ctx.ellipse(c, c, 2.2 * k, 1.5 * k, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,226,170,0.9)";
  ctx.fill();
  ctx.globalCompositeOperation = "lighter";
  const d = s.dwarf;
  for (let i = 0; i < STARS; i++) {
    const loose = Math.hypot(s.x[i] - d[0], s.z[i] - d[1]) > LOOSE;
    ctx.fillStyle = loose ? "rgba(125,211,252,0.75)" : "rgba(253,186,116,0.6)";
    ctx.fillRect(c + s.x[i] * k - 1, c - s.z[i] * k - 1, 2, 2);
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(c + SUN_X * k, c, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.8)";
  ctx.textAlign = "center";
  ctx.fillText(tr("Sola", "the Sun"), c + SUN_X * k, c + 16);
  ctx.textAlign = "left";
  ctx.fillText(tr("50 000 lysår", "50,000 light-years"), 10, size - 10);
  ctx.fillRect(10, size - 26, (50 / 3.26) * k, 2);
}

/** The numbers under the picture. */
export function streamOut(s: Stream): string {
  return `<table class="travel">
    <tr><td>${tr("Tid", "Time")}</td><td>${fmt.format(s.t)} ${tr("millioner år", "million years")}</td></tr>
    <tr><td>${tr("Nære passeringer", "Close passes")}</td><td>${s.passes}</td></tr>
    <tr><td>${tr("Stjerner revet løs", "Stars torn off")}</td><td>${fmt.format(looseShare(s) * 100)} %</td></tr></table>`;
}

/** The box. */
export function streamHtml(s: Stream, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Stjernestrømmer", "Star streams")}</div>
    <p class="muted">${tr(
      "Sagittarius-dvergen går i bane over polene til Melkeveien. Hver gang den kommer nær, river Melkeveien løs stjerner, som legger seg i to lange strømmer foran og bak den. Her ser du Melkeveien fra siden.",
      "The Sagittarius dwarf goes round over the poles of the Milky Way. Each time it comes close, the Milky Way tears stars off it, which spread into two long streams in front of it and behind it. Here you see the Milky Way from the side.",
    )}</p>
    <canvas class="web-sim stream-sim" width="300" height="300"></canvas>
    <div class="row"><button type="button" class="btn" data-act="stream-play" aria-label="${playing ? tr("Pause", "Pause") : tr("Spill av", "Play")}">${playing ? "❚❚" : "▶"}</button><button type="button" class="btn ghost" data-act="stream-reset">${tr("Start på nytt", "Start again")}</button></div>
    <div data-stream-out>${streamOut(s)}</div>
    <p class="note">${tr(
      "Strømmen til Sagittarius ble funnet i 2003 i himmelkartene fra 2MASS og SDSS, og går hele veien rundt himmelen. Gaia har siden funnet titalls strømmer til, fra dverggalakser og kulehoper som er revet i stykker. Formen på strømmene viser hvordan den mørke materien rundt Melkeveien ligger.",
      "The Sagittarius stream was found in 2003 in the sky maps from 2MASS and SDSS, and goes all the way round the sky. Gaia has since found dozens more, from dwarf galaxies and globular clusters torn apart. The shape of the streams shows how the dark matter around the Milky Way lies.",
    )}</p>`;
}
