/* ORBIT, black holes: «Bølgene fra pulsarene». Pulsars are clocks spread over the sky. Slow
   gravitational waves from pairs of supermassive black holes, with periods of years, stretch the
   space between us and them, so their ticks come a little early or late, by some tens of
   nanoseconds. For two pulsars the shifts are alike in a way that depends only on the angle θ
   between them, the Hellings–Downs curve (1983):

     Γ(θ) = 1/2 − x/4 + (3/2) x ln x,  x = (1 − cos θ)/2.

   In 2023 NANOGrav (15 years, 67 pulsars) and others found signs of it. This is a simulation, not
   their data: 67 pulsars at random, each pair measured as the curve plus noise that shrinks with
   the years watched, averaged in bins of angle. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** The Hellings–Downs curve at θ (radians). */
export function hellingsDowns(theta: number): number {
  const x = (1 - Math.cos(theta)) / 2;
  return x <= 0 ? 0.5 : 0.5 - x / 4 + 1.5 * x * Math.log(x);
}

/** A small seeded random number generator (mulberry32). */
function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PULSARS = 67;
const BINS = 12;

/** The noise on one pair after some years of watching. */
/** Set so that 15 years gives about 3–4 σ, as NANOGrav found. */
const noiseAfter = (years: number) => 1.8 * (15 / years) ** 1.2;

interface Bin {
  angle: number; // degrees, middle of the bin
  mean: number;
  error: number;
}

/** Simulated pairs, averaged in bins of angle. */
export function simulate(years: number, seed: number): Bin[] {
  const rnd = randomFrom(seed);
  const gauss = () => {
    const u = Math.max(rnd(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
  };
  const dirs = Array.from({ length: PULSARS }, () => {
    const z = 2 * rnd() - 1;
    const phi = 2 * Math.PI * rnd();
    const s = Math.sqrt(1 - z * z);
    return [s * Math.cos(phi), s * Math.sin(phi), z];
  });
  const sigma = noiseAfter(years);
  const sums = Array.from({ length: BINS }, () => [0, 0]);
  for (let i = 0; i < PULSARS; i++)
    for (let j = i + 1; j < PULSARS; j++) {
      const c = dirs[i][0] * dirs[j][0] + dirs[i][1] * dirs[j][1] + dirs[i][2] * dirs[j][2];
      const theta = Math.acos(Math.max(-1, Math.min(1, c)));
      const k = Math.min(BINS - 1, Math.floor((theta / Math.PI) * BINS));
      sums[k][0] += hellingsDowns(theta) + sigma * gauss();
      sums[k][1] += 1;
    }
  return sums.map(([sum, n], k) => ({
    angle: ((k + 0.5) * 180) / BINS,
    mean: n ? sum / n : 0,
    error: n ? sigma / Math.sqrt(n) : Infinity,
  }));
}

/** How clearly the curve stands out from no signal, in σ, from the bins. */
export function clearness(bins: Bin[]): number {
  let s = 0;
  for (const b of bins) {
    const curve = hellingsDowns((b.angle * Math.PI) / 180);
    s += (curve * b.mean) / (b.error * b.error);
  }
  let norm = 0;
  for (const b of bins) norm += hellingsDowns((b.angle * Math.PI) / 180) ** 2 / (b.error * b.error);
  return norm > 0 ? s / Math.sqrt(norm) : 0;
}

const W = 320;
const H = 170;
const LEFT = 30;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 28;
const Y_LOW = -0.4;
const Y_HIGH = 0.7;
const xOf = (deg: number) => LEFT + ((W - LEFT - RIGHT) * deg) / 180;
const yOf = (v: number) =>
  TOP + ((H - TOP - BOTTOM) * (Y_HIGH - Math.max(Y_LOW, Math.min(Y_HIGH, v)))) / (Y_HIGH - Y_LOW);

function pulsarSvg(bins: Bin[]): string {
  const curve = Array.from({ length: 91 }, (_, n) => {
    const deg = 2 * n;
    return `${n ? "L" : "M"}${xOf(deg).toFixed(1)},${yOf(hellingsDowns((deg * Math.PI) / 180)).toFixed(1)}`;
  }).join("");
  const points = bins
    .map(
      (b) =>
        `<line x1="${xOf(b.angle).toFixed(1)}" x2="${xOf(b.angle).toFixed(1)}" y1="${yOf(b.mean + b.error).toFixed(1)}" y2="${yOf(b.mean - b.error).toFixed(1)}" class="ps-error"/><circle cx="${xOf(b.angle).toFixed(1)}" cy="${yOf(b.mean).toFixed(1)}" r="3" class="ps-point"/>`,
    )
    .join("");
  const ticks = [0, 45, 90, 135, 180]
    .map(
      (d) => `<text x="${xOf(d).toFixed(1)}" y="${H - BOTTOM + 11}" class="ps-tick">${d}°</text>`,
    )
    .join("");
  return `<svg class="bh-pulsars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Hvor like pulsarparene er, mot vinkelen mellom dem", "How alike the pulsar pairs are, against the angle between them")}">
    <line x1="${LEFT}" y1="${yOf(0).toFixed(1)}" x2="${W - RIGHT}" y2="${yOf(0).toFixed(1)}" class="ps-zero"/>
    <line x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${H - BOTTOM}" class="ps-axis"/>
    <path d="${curve}" class="ps-curve"/>${points}${ticks}
    <text x="${LEFT - 4}" y="${(yOf(0.5) + 3).toFixed(1)}" class="ps-tick end">0,5</text>
    <text x="${LEFT - 4}" y="${(yOf(0) + 3).toFixed(1)}" class="ps-tick end">0</text>
    <text x="${(LEFT + W - RIGHT) / 2}" y="${H - 4}" class="ps-tick">${tr("vinkelen mellom to pulsarer", "angle between two pulsars")}</text></svg>`;
}

/** The live part. */
export function pulsarOut(years: number, seed: number): string {
  const bins = simulate(years, seed);
  const sigma = clearness(bins);
  return `${pulsarSvg(bins)}
    <p>${tr(
      `Etter ${fmt0.format(years)} år med målinger skiller kurven seg fra ingen bølger med rundt ${fmt1.format(Math.max(0, sigma))} σ.`,
      `After ${fmt0.format(years)} years of measurements the curve stands out from no waves by about ${fmt1.format(Math.max(0, sigma))} σ.`,
    )} ${
      sigma < 2
        ? tr("Det er bare støy ennå.", "It is still just noise.")
        : sigma < 5
          ? tr(
              "Kurven begynner å synes, omtrent der NANOGrav var i 2023.",
              "The curve starts to show, about where NANOGrav was in 2023.",
            )
          : tr("Kurven er tydelig.", "The curve is clear.")
    }</p>`;
}

/** The box. */
export function pulsarHtml(years: number, seed: number): string {
  return `<div class="kicker spaced">${tr("Bølgene fra pulsarene", "The waves from the pulsars")}</div>
    <p class="muted">${tr(
      "Par av supermassive svarte hull i galakser langt unna sender ut gravitasjonsbølger som tar flere år per svingning. De strekker rommet mellom oss og pulsarene, så tikkene deres kommer litt for tidlig eller for sent. To pulsarer tett sammen påvirkes likt, to på hver sin side litt likt, to i rett vinkel motsatt: Hellings–Downs-kurven, fingeravtrykket til bølgene.",
      "Pairs of supermassive black holes in distant galaxies send out gravitational waves that take years per swing. They stretch the space between us and the pulsars, so their ticks come a little early or late. Two pulsars close together are pushed alike, two on opposite sides a little alike, two at right angles the opposite way: the Hellings–Downs curve, the fingerprint of the waves.",
    )}</p>
    <label class="roche-slider">${tr("År med målinger", "Years of measurements")}
      <input type="range" data-pulsars min="1" max="25" value="${years}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="pulsars-new">${tr("Nye pulsarer", "New pulsars")}</button></div>
    <div data-pulsars-out>${pulsarOut(years, seed)}</div>
    <p class="note">${tr(
      "En simulering, ikke NANOGravs data: 67 pulsarer tilfeldig på himmelen, hvert par målt som kurven pluss støy, og snittet i tolv vinkelbånd. I 2023 fant NANOGrav (15 år, 67 pulsarer), EPTA, PPTA og CPTA tegn til kurven, med rundt 3–4 σ.",
      "A simulation, not NANOGrav's data: 67 pulsars at random on the sky, each pair measured as the curve plus noise, and averaged in twelve bands of angle. In 2023 NANOGrav (15 years, 67 pulsars), EPTA, PPTA and CPTA found signs of the curve, at about 3–4 σ.",
    )}</p>`;
}
