/* ORBIT level 5: «Maneter i hopen». A spiral galaxy that rushes through the hot gas of a
   cluster meets a head wind. Where the wind pushes harder than the galaxy's own pull holds its
   gas (Gunn and Gott 1972: ρv² > 2πG Σ_stars Σ_gas), the gas is torn off and trails behind in
   tails, where new stars light up: a jellyfish galaxy. The gas of the cluster follows a β-model
   like the one for Coma (n₀ = 3.4·10⁻³ cm⁻³, r_c = 0.3 Mpc, β = 0.75), and the galaxy is like the
   Milky Way: 5·10¹⁰ solar masses of stars in a disc with scale length 3 kpc and 10¹⁰ of gas
   with 5 kpc. The tails are drawn, not computed: the gas is blown downstream and spreads. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const G = 6.674e-8; // cgs
const PROTON = 1.6726e-24; // g
const PER_ELECTRON = 1.17; // protons' worth of mass per electron
const SUN_PER_PC2 = 2.089e-4; // g/cm² for one solar mass per square parsec
const N0 = 3.4e-3; // cm⁻³
const CORE = 0.3; // Mpc
const BETA = 0.75;
const STARS = 5e10;
const GAS = 1e10;
const H_STARS = 3; // kpc
const H_GAS = 5; // kpc
const ROTATION = 0.225; // kpc per Myr (220 km/s)
const KMS_IN_KPC_MYR = 1.0227e-3;
/** How far the galaxy is let go from the middle, Mpc. */
export const EDGE = 2;
/** Myr per step of the simulation. */
const STEP = 5;

/** Electrons per cm³ in the gas of the cluster at r Mpc from the middle. */
export const densityAt = (r: number): number => N0 * (1 + (r / CORE) ** 2) ** (-1.5 * BETA);

/** The head wind, dyn/cm², at a speed in km/s. */
export const windOf = (n: number, kms: number): number =>
  PER_ELECTRON * PROTON * n * (kms * 1e5) ** 2;

const surface = (mass: number, h: number, r: number) =>
  (mass / (2 * Math.PI * (h * 1000) ** 2)) * Math.exp(-r / h) * SUN_PER_PC2;

/** What holds the gas at r kpc from the middle of the galaxy, dyn/cm². */
export const holdAt = (r: number): number =>
  2 * Math.PI * G * surface(STARS, H_STARS, r) * surface(GAS, H_GAS, r);

/** Gas further out than this (kpc) is torn off. */
export function stripRadius(wind: number): number {
  if (wind <= 0) return Infinity;
  return Math.max(0, Math.log(holdAt(0) / wind) / (1 / H_STARS + 1 / H_GAS));
}

/** The share of the gas inside r kpc. */
export const gasInside = (r: number): number =>
  r === Infinity ? 1 : 1 - (1 + r / H_GAS) * Math.exp(-r / H_GAS);

function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** A radius drawn from an exponential disc (r e^(−r/h)), cut at 25 kpc. */
const discRadius = (h: number, r: () => number) =>
  Math.min(25, -h * Math.log(Math.max(1e-9, r() * r())));

interface Jelly {
  /** where the galaxy is on its path through the cluster, Mpc (the middle is 0) */
  at: number;
  /** speed, km/s */
  speed: number;
  myr: number;
  /** the smallest stripping radius so far, kpc */
  stripped: number;
  stars: { r: number; a: number }[];
  gas: {
    r: number;
    a: number;
    free: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    /** between 0 and 1: how easily it is blown; the slowest quarter become knots of new stars */
    knot: number;
  }[];
}

export function createJelly(at = 1.5, speed = 1500, seed = 1972): Jelly {
  const r = random(seed);
  const stars = Array.from({ length: 500 }, () => ({
    r: discRadius(H_STARS, r),
    a: r() * 2 * Math.PI,
  }));
  const gas = Array.from({ length: 500 }, () => ({
    r: discRadius(H_GAS, r),
    a: r() * 2 * Math.PI,
    free: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    age: 0,
    knot: r(),
  }));
  return { at, speed, myr: 0, stripped: Infinity, stars, gas };
}

/** The wind and stripping radius where the galaxy is now. */
const windNow = (j: Jelly): number => windOf(densityAt(Math.abs(j.at)), j.speed);

/** One step: the galaxy moves on (when falling), turns, and loses what the wind tears off. */
export function stepJelly(j: Jelly, falling: boolean): void {
  if (falling) j.at = Math.max(-EDGE, j.at - j.speed * KMS_IN_KPC_MYR * STEP * 1e-3);
  j.myr += STEP;
  j.stripped = Math.min(j.stripped, stripRadius(windNow(j)));
  const spin = (r: number) => (ROTATION / Math.max(r, 1)) * STEP;
  for (const s of j.stars) s.a += spin(s.r);
  const push = 0.004 * STEP;
  for (const g of j.gas) {
    if (!g.free) {
      g.a += spin(g.r);
      if (g.r > j.stripped) {
        g.free = true;
        g.x = g.r * Math.cos(g.a);
        g.y = g.r * Math.sin(g.a);
        g.vx = 0;
        g.vy = 0.15 * ROTATION * Math.cos(g.a);
      }
      continue;
    }
    g.vx = Math.min(0.08 + 0.14 * g.knot, g.vx + push * (0.4 + g.knot));
    g.vy *= 0.97;
    g.x += g.vx * STEP;
    g.y += g.vy * STEP;
    g.age += STEP;
  }
}

/** The galaxy face on, moving left; its tails stream to the right. */
export function paintJelly(ctx: CanvasRenderingContext2D, j: Jelly, w: number, h: number): void {
  const n = densityAt(Math.abs(j.at));
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = `rgba(167,139,250,${Math.min(0.18, (n / N0) * 0.18 + 0.02).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  const cx = w * 0.28;
  const cy = h * 0.46;
  const scale = w / 100; // px per kpc
  for (const s of j.stars) {
    ctx.fillStyle = "rgba(253,230,138,0.75)";
    ctx.fillRect(cx + s.r * Math.cos(s.a) * scale - 1, cy + s.r * Math.sin(s.a) * scale - 1, 2, 2);
  }
  for (const g of j.gas) {
    const x = g.free ? g.x : g.r * Math.cos(g.a);
    const y = g.free ? g.y : g.r * Math.sin(g.a);
    const px = cx + x * scale;
    if (px > w + 4) continue;
    // Knots in the tail light up with new stars after a while.
    const lit = g.free && g.age > 150 && g.knot < 0.25;
    ctx.fillStyle = lit ? "rgba(244,114,182,0.95)" : "rgba(96,165,250,0.8)";
    ctx.beginPath();
    ctx.arc(px, cy + y * scale, lit ? 2.4 : 1.8, 0, 2 * Math.PI);
    ctx.fill();
  }
  // Where in the cluster: a bar from the edge through the middle and out.
  const y0 = h - 22;
  ctx.strokeStyle = "rgba(226,232,240,0.35)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(30, y0);
  ctx.lineTo(w - 30, y0);
  ctx.stroke();
  const mid = w / 2;
  ctx.fillStyle = "rgba(167,139,250,0.9)";
  ctx.beginPath();
  ctx.arc(mid, y0, 5, 0, 2 * Math.PI);
  ctx.fill();
  const px = mid + (j.at / EDGE) * (w / 2 - 30);
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath();
  ctx.arc(px, y0, 7, 0, 2 * Math.PI);
  ctx.fill();
  ctx.font = "18px system-ui, sans-serif";
  ctx.fillStyle = "rgba(226,232,240,0.8)";
  ctx.textAlign = "center";
  ctx.fillText(tr("midten av hopen", "middle of the cluster"), mid, y0 - 14);
  ctx.textAlign = "left";
  ctx.fillText(tr("← galaksen farer denne veien", "← the galaxy rushes this way"), 14, 26);
}

/** The live numbers. */
export function jellyOut(j: Jelly): string {
  const n = densityAt(Math.abs(j.at));
  const wind = windNow(j);
  const now = stripRadius(wind);
  const kept = gasInside(j.stripped);
  return `<table class="travel">
      <tr><td>${tr("Fra midten av hopen", "From the middle of the cluster")}</td><td>${fmt1.format(Math.abs(j.at) * 3.26)} ${tr("millioner lysår", "million light years")}</td></tr>
      <tr><td>${tr("Gass i hopen", "Gas in the cluster")}</td><td>${fmt1.format(n * 1000)} ${tr("atomer per liter", "atoms per litre")}</td></tr>
      <tr><td>${tr("Gassen rives av utenfor", "Gas is torn off beyond")}</td><td>${now === Infinity ? "–" : `${fmt.format(now * 3.26)} ${tr("tusen lysår", "thousand light years")}`}</td></tr>
      <tr><td>${tr("Gass igjen i galaksen", "Gas left in the galaxy")}</td><td><b>${fmt.format(kept * 100)} %</b></td></tr>
      <tr><td>${tr("Tid", "Time")}</td><td>${fmt.format(j.myr)} ${tr("millioner år", "million years")}</td></tr>
    </table>`;
}

/** The box. */
export function jellyHtml(j: Jelly, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Maneter i hopen", "Jellyfish in the cluster")}</div>
    <p class="muted">${tr(
      "En spiralgalakse som farer gjennom den varme gassen i en hop, får motvind. Der vinden presser hardere enn galaksen holder på gassen sin, rives gassen av og blir hengende etter i haler. I halene tennes nye stjerner (rosa): en manet-galakse. Slipp galaksen inn mot midten av hopen.",
      "A spiral galaxy that rushes through the hot gas of a cluster meets a head wind. Where the wind pushes harder than the galaxy holds on to its gas, the gas is torn off and trails behind in tails. New stars light up in the tails (pink): a jellyfish galaxy. Let the galaxy fall in towards the middle of the cluster.",
    )}</p>
    <canvas class="jelly-sim" width="600" height="360"></canvas>
    <div class="row life-presets">
      <button type="button" class="btn" data-act="jelly-play">${playing ? "❚❚" : tr("▶ Fall gjennom hopen", "▶ Fall through the cluster")}</button>
      <button type="button" class="btn ghost" data-act="jelly-reset">${tr("Ny galakse", "New galaxy")}</button>
    </div>
    <label class="roche-slider">${tr("Fart", "Speed")} <span data-jelly-speed>${fmt.format(j.speed)} km/s</span>
      <input type="range" data-jelly min="0" max="3000" step="100" value="${j.speed}"/></label>
    <div data-jelly-out>${jellyOut(j)}</div>
    <p class="note">${tr(
      "Gunn og Gott 1972. Gassen i hopen som i Comahopen (β-modell), galaksen som Melkeveien. Halene er tegnet, ikke regnet ut. Ekte maneter, som ESO 137-001 i Norma-hopen og JO206, har haler på over 100 000 lysår. Uten gass lager galaksen ikke nye stjerner, og blir etter hvert rød: en grunn til at hopene er fulle av røde galakser.",
      "Gunn and Gott 1972. The gas of the cluster as in the Coma Cluster (β-model), the galaxy like the Milky Way. The tails are drawn, not computed. Real jellyfish, such as ESO 137-001 in the Norma Cluster and JO206, have tails over 100,000 light years long. Without gas the galaxy makes no new stars and in time turns red: one reason the clusters are full of red galaxies.",
    )}</p>`;
}
