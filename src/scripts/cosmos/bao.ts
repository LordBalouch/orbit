/* ORBIT level 6: «Standardlinjalen». Before the universe turned transparent, sound waves ran
   through the hot plasma. When it cooled, at 380 000 years, they froze where they were, 147
   megaparsecs (480 million light years, measured now) from where they started: the sound horizon
   r_d. Galaxies are still a little more often that far apart. Measured at several redshifts it
   is a ruler: DESI's first year (DESI Collaboration 2024, arXiv:2404.03002, Table 1) gives the
   distance across the sky, D_M / r_d, at five redshifts.

   A slider sets the share of matter in a flat universe (the rest is dark energy). The scale,
   c / (H0 r_d), is fitted freely, as DESI does without Planck, so only the shape decides. The
   drawing is each distance divided by what Planck 2018 predicts. */

import { LOCALE, tr } from "../shared/language.ts";
import { HUBBLE, LIGHT_SPEED_KMS, MATTER, MLY_PER_MPC } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** The sound horizon from Planck 2018, in Mpc. */
const SOUND_HORIZON = 147.09;

/** DESI 2024: effective redshift, D_M / r_d and its error. */
const DESI: readonly (readonly [number, number, number])[] = [
  [0.51, 13.62, 0.25],
  [0.71, 16.85, 0.32],
  [0.93, 21.71, 0.28],
  [1.32, 27.79, 0.69],
  [2.33, 39.71, 0.94],
];

/** ∫ dz / E from 0 to z for a flat universe with this share of matter. */
export function integralOf(z: number, matter: number): number {
  const steps = 400;
  const h = z / steps;
  const f = (x: number) => 1 / Math.sqrt(matter * (1 + x) ** 3 + 1 - matter);
  let s = 0;
  for (let k = 0; k < steps; k++) s += 0.5 * h * (f(k * h) + f((k + 1) * h));
  return s;
}

/** Planck's prediction for D_M / r_d. */
const planckOf = (z: number) =>
  (LIGHT_SPEED_KMS / (HUBBLE * SOUND_HORIZON)) * integralOf(z, MATTER);

/** The fit for a share of matter: the free scale and χ². */
export function baoFitOf(matter: number): { scale: number; chi2: number } {
  const is = DESI.map(([z]) => integralOf(z, matter));
  let num = 0;
  let den = 0;
  DESI.forEach(([, d, e], k) => {
    num += (d * is[k]) / e ** 2;
    den += is[k] ** 2 / e ** 2;
  });
  const scale = num / den;
  const chi2 = DESI.reduce((s, [, d, e], k) => s + ((d - scale * is[k]) / e) ** 2, 0);
  return { scale, chi2 };
}

/** The share of matter that fits best, to the nearest half per cent. */
export const BAO_BEST: { matter: number; chi2: number } = (() => {
  let best = { matter: 0.1, chi2: Infinity };
  for (let k = 20; k <= 160; k++) {
    const f = baoFitOf(k / 200);
    if (f.chi2 < best.chi2) best = { matter: k / 200, chi2: f.chi2 };
  }
  return best;
})();

/** How big the ring looks at redshift z: its radius in degrees, with Planck. */
export const ringDegrees = (z: number): number => (180 / Math.PI) * (1 / planckOf(z));

// The drawing.
const W = 300;
const H = 150;
const LEFT = 34;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 26;
const Z_MAX = 2.5;
const R_LOW = 0.88;
const R_HIGH = 1.12;
const xOf = (z: number) => LEFT + ((W - LEFT - RIGHT) * z) / Z_MAX;
const yOf = (r: number) =>
  TOP + ((H - TOP - BOTTOM) * (R_HIGH - Math.min(R_HIGH, Math.max(R_LOW, r)))) / (R_HIGH - R_LOW);

function baoSvg(matter: number): string {
  const { scale } = baoFitOf(matter);
  const points: string[] = [];
  for (let k = 1; k <= 60; k++) {
    const z = (k / 60) * Z_MAX;
    points.push(
      `${xOf(z).toFixed(1)},${yOf((scale * integralOf(z, matter)) / planckOf(z)).toFixed(1)}`,
    );
  }
  const data = DESI.map(([z, d, e]) => {
    const p = planckOf(z);
    return `<line class="ba-bar" x1="${xOf(z).toFixed(1)}" x2="${xOf(z).toFixed(1)}" y1="${yOf((d - e) / p).toFixed(1)}" y2="${yOf((d + e) / p).toFixed(1)}"/><circle class="ba-dot" cx="${xOf(z).toFixed(1)}" cy="${yOf(d / p).toFixed(1)}" r="3"/>`;
  }).join("");
  const ticksZ = [0, 0.5, 1, 1.5, 2, 2.5]
    .map(
      (t) =>
        `<text class="ba-tick" x="${xOf(t).toFixed(1)}" y="${H - BOTTOM + 12}">${fmt1.format(t)}</text>`,
    )
    .join("");
  const ticksR = [0.9, 1, 1.1]
    .map(
      (t) =>
        `<text class="ba-tick end" x="${LEFT - 4}" y="${(yOf(t) + 3).toFixed(1)}">${t === 1 ? "Planck" : `${t > 1 ? "+" : "−"}${fmt.format(Math.abs(t - 1) * 100)} %`}</text>`,
    )
    .join("");
  return `<svg class="bh-bao" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Avstandene DESI målte med linjalen, mot Planck", "The distances DESI measured with the ruler, against Planck")}">
    <line class="ba-axis" x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}"/>
    <line class="ba-zero" x1="${LEFT}" y1="${yOf(1).toFixed(1)}" x2="${W - RIGHT}" y2="${yOf(1).toFixed(1)}"/>
    ${ticksZ}${ticksR}
    <polyline class="ba-curve" points="${points.join(" ")}"/>
    ${data}
    <text class="ba-tick" x="${((LEFT + W - RIGHT) / 2).toFixed(1)}" y="${H - 2}">${tr("rødforskyvning z", "redshift z")}</text>
  </svg>`;
}

const shareText = (x: number) => `${fmt1.format(x * 100)} %`;

/** The drawing and the numbers for a share of matter. */
export function baoOut(matter: number): string {
  const sigma = Math.sqrt(Math.max(0, baoFitOf(matter).chi2 - BAO_BEST.chi2));
  const verdict =
    sigma < 2
      ? tr("Passer godt.", "Fits well.")
      : sigma < 4
        ? tr("Passer nesten.", "Nearly fits.")
        : tr(
            `Passer dårlig: ${fmt.format(sigma)} standardavvik fra det beste.`,
            `Fits badly: ${fmt.format(sigma)} standard deviations from the best.`,
          );
  return `${baoSvg(matter)}
    <table class="travel">
      <tr><td>${tr("Stoff", "Matter")}</td><td><b>${shareText(matter)}</b>, ${tr("mørk energi", "dark energy")} ${shareText(1 - matter)}</td></tr>
      <tr><td>${tr("Beste for DESI", "Best for DESI")}</td><td><b>${shareText(BAO_BEST.matter)}</b> ${tr("stoff", "matter")}</td></tr>
    </table>
    <p class="${sigma < 4 ? "muted" : "warn"}">${verdict}</p>`;
}

/** The box in the overview. */
export function baoHtml(matter: number): string {
  const ly = (SOUND_HORIZON * MLY_PER_MPC) / 1000; // billions of light years
  return `<div class="kicker spaced">${tr("Standardlinjalen", "The standard ruler")}</div>
    <p class="muted">${tr(
      `Før universet ble gjennomsiktig, gikk lydbølger gjennom den varme gassen. Da det ble kaldt nok, 380 000 år etter Big Bang, frøs de fast. Derfor ligger galakser fortsatt litt oftere ${fmt.format(SOUND_HORIZON)} megaparsec fra hverandre, ${fmt.format(ly * 1000)} millioner lysår målt i dag. Det er en linjal vi kan legge ut på himmelen. Ved z = 0,5 er ringen ${fmt1.format(ringDegrees(0.51))} grader i radius, ${fmt.format(ringDegrees(0.51) / 0.52)} ganger bredden av fullmånen.`,
      `Before the universe turned transparent, sound waves ran through the hot gas. When it was cold enough, 380,000 years after the Big Bang, they froze in place. That is why galaxies are still a little more often ${fmt.format(SOUND_HORIZON)} megaparsecs apart, ${fmt.format(ly * 1000)} million light years measured today. It is a ruler we can lay out on the sky. At z = 0.5 the ring is ${fmt1.format(ringDegrees(0.51))} degrees in radius, ${fmt.format(ringDegrees(0.51) / 0.52)} times the width of the full Moon.`,
    )}</p>
    <p class="muted">${tr(
      "DESI har målt linjalen ved fem rødforskyvninger. Prikkene er avstandene den gir, delt på det Planck spår. Dra andelen stoff (resten er mørk energi) og se hvilken form som passer.",
      "DESI has measured the ruler at five redshifts. The dots are the distances it gives, divided by what Planck predicts. Drag the share of matter (the rest is dark energy) and see which shape fits.",
    )}</p>
    <label class="roche-slider">${tr("Stoff", "Matter")}
      <input type="range" data-bao min="10" max="100" value="${Math.round(matter * 100)}"/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="bao" data-m="1">${tr("Bare stoff", "Only matter")}</button><button type="button" class="btn ghost" data-act="bao" data-m="${MATTER}">Planck</button><button type="button" class="btn ghost" data-act="bao" data-m="${BAO_BEST.matter}">${tr("Beste for DESI", "Best for DESI")}</button></div>
    <div data-bao-out>${baoOut(matter)}</div>
    <p class="note">${tr(
      "Skalaen (lysfarten delt på Hubble-konstanten ganger linjalen) er fri, så det er formen som avgjør, som når DESI måler uten Planck. Bare avstanden på tvers av himmelen er med, ikke den langs siktlinja. Punktet ved z = 0,71 ligger kjent lavt. Data: DESI 2024 (første år). DESI fant også tegn på at mørk energi kanskje svekkes med tiden; det er ikke avgjort.",
      "The scale (the speed of light divided by the Hubble constant times the ruler) is free, so the shape decides, as when DESI measures without Planck. Only the distance across the sky is used, not the one along the line of sight. The point at z = 0.71 is known to sit low. Data: DESI 2024 (first year). DESI also found hints that dark energy may weaken with time; that is not settled.",
    )}</p>`;
}
