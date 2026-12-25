/* ORBIT level 6: «Hva universet er laget av, gjennom tiden». Today the universe is 68 % dark
   energy, 26 % dark matter, 5 % ordinary matter and a trace of light and neutrinos. But each
   thins out in its own way as space grows: light and neutrinos as a⁻⁴ (fewer per volume, and
   each stretched), matter as a⁻³, dark energy not at all. So light ruled the first 50 000 years,
   matter until 3.6 billion years ago, and dark energy since. The shares are the Planck 2018 values
   of cosmology.ts, with ordinary matter Ω_b h² = 0.02237 and photons Ω_γ h² = 2.47·10⁻⁵ (the rest
   of the radiation is neutrinos, taken as massless). Time from the scale factor, integrated here
   from far before the first second to 100 billion years ahead. */

import { LOCALE, tr } from "../shared/language.ts";
import { DARK_ENERGY, HUBBLE, MATTER, RADIATION } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2s = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

const H2 = (HUBBLE / 100) ** 2;
const PHOTONS = 2.47e-5 / H2;
const BARYONS = 0.02237 / H2;

interface Part {
  name: string;
  today: number;
  /** How it thins out: the power of the scale factor. */
  power: number;
  color: string;
}

const PARTS: readonly Part[] = [
  { name: tr("Lys", "Light"), today: PHOTONS, power: 4, color: "#fde047" },
  { name: tr("Nøytrinoer", "Neutrinos"), today: RADIATION - PHOTONS, power: 4, color: "#fb923c" },
  { name: tr("Vanlig stoff", "Ordinary matter"), today: BARYONS, power: 3, color: "#7dd3fc" },
  { name: tr("Mørk materie", "Dark matter"), today: MATTER - BARYONS, power: 3, color: "#a78bfa" },
  { name: tr("Mørk energi", "Dark energy"), today: DARK_ENERGY, power: 0, color: "#4ade80" },
];

/** The shares at scale factor a, adding up to one. */
export function sharesAt(a: number): number[] {
  const d = PARTS.map((p) => p.today * a ** -p.power);
  const sum = d.reduce((s, x) => s + x, 0);
  return d.map((x) => x / sum);
}

// Time against scale factor: t = ∫ d ln a / H, from ln a = −35 to ln 30, in Gyr.
const HUBBLE_GYR = 977.792221 / HUBBLE;
const LN_LOW = -35;
const LN_HIGH = Math.log(30);
const STEPS = 6000;
const LN_A = new Float64Array(STEPS + 1);
const TIME = new Float64Array(STEPS + 1);
{
  const f = (x: number) => {
    const a = Math.exp(x);
    return HUBBLE_GYR / Math.sqrt(RADIATION * a ** -4 + MATTER * a ** -3 + DARK_ENERGY);
  };
  const h = (LN_HIGH - LN_LOW) / STEPS;
  LN_A[0] = LN_LOW;
  // Before ln a = −35 only radiation counts, and t = a² / (2 H0 √Ω_r).
  TIME[0] = (HUBBLE_GYR * Math.exp(2 * LN_LOW)) / (2 * Math.sqrt(RADIATION));
  for (let k = 1; k <= STEPS; k++) {
    LN_A[k] = LN_LOW + k * h;
    TIME[k] = TIME[k - 1] + 0.5 * h * (f(LN_A[k - 1]) + f(LN_A[k]));
  }
}

/** The scale factor at a time since the Big Bang (Gyr). */
export function scaleAt(gyr: number): number {
  let lo = 0;
  let hi = STEPS;
  if (gyr <= TIME[0]) return Math.sqrt(gyr / TIME[0]) * Math.exp(LN_LOW);
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (TIME[mid] < gyr) lo = mid;
    else hi = mid;
  }
  const f = (gyr - TIME[lo]) / (TIME[hi] - TIME[lo]);
  return Math.exp(LN_A[lo] + f * (LN_A[hi] - LN_A[lo]));
}

/** The time (Gyr) at a scale factor. */
export function timeAt(a: number): number {
  const x = Math.log(a);
  if (x <= LN_LOW) return TIME[0] * Math.exp(2 * (x - LN_LOW));
  const k = Math.min(STEPS - 1, Math.floor(((x - LN_LOW) / (LN_HIGH - LN_LOW)) * STEPS));
  const f = (x - LN_A[k]) / (LN_A[k + 1] - LN_A[k]);
  return TIME[k] + f * (TIME[k + 1] - TIME[k]);
}

/** When light and matter weighed the same, and when matter and dark energy did (Gyr). */
export const LIGHT_TO_MATTER = timeAt(RADIATION / MATTER);
export const MATTER_TO_DARK = timeAt((MATTER / DARK_ENERGY) ** (1 / 3));
export const NOW = timeAt(1);

const SECOND_GYR = 1 / (1e9 * 365.25 * 86400);

/** A time since the Big Bang in words. */
export function timeText(gyr: number): string {
  const s = gyr / SECOND_GYR;
  const years = gyr * 1e9;
  if (s < 90)
    return `${fmt2s.format(s)} ${fmt2s.format(s) === "1" ? tr("sekund", "second") : tr("sekunder", "seconds")}`;
  if (s < 5400) return `${fmt.format(s / 60)} ${tr("minutter", "minutes")}`;
  if (s < 2 * 86400) return `${fmt.format(s / 3600)} ${tr("timer", "hours")}`;
  if (years < 2) return `${fmt.format(s / 86400)} ${tr("dager", "days")}`;
  if (years < 1e6)
    return `${fmt.format(Math.round(years / (years < 1e4 ? 1 : 1000)) * (years < 1e4 ? 1 : 1000))} ${tr("år", "years")}`;
  if (years < 1e9) return `${fmt.format(years / 1e6)} ${tr("millioner år", "million years")}`;
  return `${fmt1.format(gyr)} ${fmt1.format(gyr) === "1" ? tr("milliard år", "billion years") : tr("milliarder år", "billion years")}`;
}

/** The slider: 0..1000 on log time from one second to 100 billion years. */
const T_LOW = SECOND_GYR;
const T_HIGH = 100;
export const recipeTimeOf = (s: number): number => T_LOW * (T_HIGH / T_LOW) ** (s / 1000);
export const sliderOfRecipeTime = (gyr: number): number =>
  Math.round((1000 * Math.log(gyr / T_LOW)) / Math.log(T_HIGH / T_LOW));

// The drawing: the shares stacked against log time.
const W = 300;
const H = 120;
const LEFT = 6;
const RIGHT = 6;
const TOP = 6;
const BOTTOM = 22;
const xOf = (gyr: number) =>
  LEFT + ((W - LEFT - RIGHT) * Math.log(gyr / T_LOW)) / Math.log(T_HIGH / T_LOW);

function recipeSvg(gyr: number): string {
  const n = 160;
  const columns: number[][] = [];
  const xs: number[] = [];
  for (let k = 0; k <= n; k++) {
    const t = T_LOW * (T_HIGH / T_LOW) ** (k / n);
    xs.push(xOf(t));
    columns.push(sharesAt(scaleAt(t)));
  }
  const yOf = (f: number) => TOP + (H - TOP - BOTTOM) * f;
  const bands = PARTS.map((p, j) => {
    const below = columns.map((c) => c.slice(0, j).reduce((s, x) => s + x, 0));
    const above = columns.map((c, k) => below[k] + c[j]);
    const top = xs.map((x, k) => `${x.toFixed(1)},${yOf(below[k]).toFixed(1)}`);
    const bottom = xs.map((x, k) => `${x.toFixed(1)},${yOf(above[k]).toFixed(1)}`).reverse();
    return `<polygon fill="${p.color}" opacity="0.85" points="${[...top, ...bottom].join(" ")}"/>`;
  }).join("");
  const ticks: [number, string][] = [
    [SECOND_GYR, tr("1 s", "1 s")],
    [SECOND_GYR * 3600 * 24 * 365.25, tr("1 år", "1 yr")],
    [1e-6, tr("1 000 år", "1,000 yr")],
    [1e-3, tr("1 mill. år", "1 Myr")],
    [1, tr("1 mrd. år", "1 Gyr")],
  ];
  const marks = ticks
    .map(
      ([t, label]) => `<text class="rt-tick" x="${xOf(t).toFixed(1)}" y="${H - 6}">${label}</text>`,
    )
    .join("");
  const x = xOf(gyr).toFixed(1);
  return `<svg class="bh-recipe" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Hva universet er laget av, gjennom tiden", "What the universe is made of, through time")}">
    ${bands}
    <line class="rt-now" x1="${x}" x2="${x}" y1="${TOP - 2}" y2="${H - BOTTOM + 2}"/>
    ${marks}
  </svg>`;
}

/** The drawing and the shares at a time. */
export function recipeTimeOut(gyr: number): string {
  const shares = sharesAt(scaleAt(gyr));
  const rows = PARTS.map(
    (p, k) =>
      `<tr><td><span class="rt-key" style="background:${p.color}"></span>${p.name}</td><td><b>${shares[k] < 1e-6 ? tr("under 0,0001 %", "under 0.0001 %") : shares[k] < 0.001 ? `${fmt2s.format(shares[k] * 100)} %` : `${fmt1.format(shares[k] * 100)} %`}</b></td></tr>`,
  ).join("");
  const era =
    gyr < LIGHT_TO_MATTER
      ? tr("Lyset styrer: det veier mest.", "Light rules: it weighs the most.")
      : gyr < MATTER_TO_DARK
        ? gyr < 0.2
          ? tr(
              "Stoffet styrer, mest mørk materie. Tyngden bremser utvidelsen og drar stoffet sammen i klumper.",
              "Matter rules, mostly dark matter. Its gravity brakes the expansion and pulls matter together in clumps.",
            )
          : tr(
              "Stoffet styrer, mest mørk materie. Tyngden bremser utvidelsen, og galaksene vokser fram.",
              "Matter rules, mostly dark matter. Its gravity brakes the expansion, and the galaxies grow.",
            )
        : tr(
            "Mørk energi styrer, og utvidelsen går stadig fortere.",
            "Dark energy rules, and the expansion keeps speeding up.",
          );
  return `${recipeSvg(gyr)}
    <table class="travel">
      <tr><td>${tr("Tid etter Big Bang", "Time after the Big Bang")}</td><td><b>${timeText(gyr)}</b></td></tr>
      ${rows}
    </table>
    <p class="muted">${era}</p>`;
}

const PRESETS: readonly (readonly [number, string])[] = [
  [SECOND_GYR, tr("1 sekund", "1 second")],
  [3.72e-4, tr("372 000 år", "372,000 years")],
  [1, tr("1 milliard år", "1 billion years")],
  [NOW, tr("I dag", "Today")],
  [50, tr("Om 36 milliarder år", "In 36 billion years")],
];

/** The box in the overview. */
export function recipeTimeHtml(gyr: number): string {
  return `<div class="kicker spaced">${tr("Hva universet er laget av, gjennom tiden", "What the universe is made of, through time")}</div>
    <p class="muted">${tr(
      `I dag er universet mest mørk energi. Men slik var det ikke alltid. Når rommet vokser, tynnes lyset ut fortest, så stoffet, og mørk energi ikke i det hele tatt. Lyset veide mest de første ${fmt.format(Math.round(LIGHT_TO_MATTER * 1e6) * 1000)} årene, stoffet fram til for ${fmt1.format(NOW - MATTER_TO_DARK)} milliarder år siden, og mørk energi siden.`,
      `Today the universe is mostly dark energy. But it was not always so. As space grows, light thins out fastest, then matter, and dark energy not at all. Light weighed the most for the first ${fmt.format(Math.round(LIGHT_TO_MATTER * 1e6) * 1000)} years, matter until ${fmt1.format(NOW - MATTER_TO_DARK)} billion years ago, and dark energy since.`,
    )}</p>
    <label class="roche-slider">${tr("Tid etter Big Bang", "Time after the Big Bang")}
      <input type="range" data-recipe-time min="0" max="1000" value="${sliderOfRecipeTime(gyr)}"/></label>
    <div class="row life-presets">${PRESETS.map(([t, name]) => `<button type="button" class="btn ghost" data-act="recipe-time" data-t="${t}">${name}</button>`).join("")}</div>
    <div data-recipe-time-out>${recipeTimeOut(gyr)}</div>
    <p class="note">${tr(
      "Andelene er av energien (eller massen) per volum. Nøytrinoene er regnet som masseløse; de har litt masse og blir til stoff etter hvert, men det endrer bare rundt en tidel av en prosent i dag. Planck 2018.",
      "The shares are of the energy (or mass) per volume. The neutrinos are taken as massless; they have a little mass and turn into matter in time, but that changes only about a tenth of a per cent today. Planck 2018.",
    )}</p>`;
}
