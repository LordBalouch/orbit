/* ORBIT level 4: «Galakser uten mørk materie». In 2018 Pieter van Dokkum and his team measured
   the globular clusters in the faint galaxy NGC 1052-DF2 and found them barely moving, about
   8.5 km/s against each other. How fast things move tells how much mass holds them, here with
   M = 4σ²R/G (Wolf et al. 2010) inside the half-light radius R = 2.2 kpc. That comes out about
   the same as the stars alone, about 2·10⁸ suns, so there is little or no room for dark
   matter. A normal galaxy with that many stars would have its clusters moving at 30 km/s or
   more. Oddly, this backs dark matter: if extra gravity came from a changed law of gravity
   instead, every galaxy would feel it. The speeds of the ten clusters are drawn to match the
   spread, not the real ones. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const G = 4.301e-6; // kpc (km/s)² per sun
const RADIUS = 2.2; // kpc
export const DF2_STARS = 2e8;
export const DF2_SIGMA = 8.5;
export const NORMAL_SIGMA = 30;

/** Mass inside the half-light radius from the spread of speeds, in suns. */
export const massFrom = (sigma: number): number => (4 * sigma * sigma * RADIUS) / G;

/** Ten fixed draws from a standard normal, so the clusters keep their order as σ changes. */
const DRAWS = [-1.6, -1.1, -0.7, -0.4, -0.1, 0.15, 0.45, 0.8, 1.2, 1.5];

function speedsSvg(sigma: number): string {
  const W = 300;
  const H = 70;
  const x = (v: number) => W / 2 + (v / 60) * (W / 2 - 10);
  const dots = DRAWS.map(
    (d) => `<circle cx="${x(d * sigma).toFixed(1)}" cy="28" r="5" class="nodm-gc"/>`,
  ).join("");
  const ticks = [-50, -25, 0, 25, 50]
    .map((v) => `<text x="${x(v)}" y="${H - 8}" text-anchor="middle" class="rc-tick">${v}</text>`)
    .join("");
  return `<svg class="nodm-speeds" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Farten til kulehopene", "The speeds of the globular clusters")}">
    <line x1="10" x2="${W - 10}" y1="28" y2="28" class="nodm-axis"/>${dots}${ticks}
    <text x="${W / 2}" y="10" text-anchor="middle" class="rc-tick">${tr("fart mot og fra oss i forhold til galaksen, km/s", "speed towards and away relative to the galaxy, km/s")}</text></svg>`;
}

/** The part that changes with the slider. */
export function noDarkOut(sigma: number): string {
  const mass = massFrom(sigma);
  const ratio = mass / DF2_STARS;
  const verdict =
    ratio < 2
      ? tr(
          "Massen fra farten er omtrent det stjernene veier. Det er ikke plass til mørk materie.",
          "The mass from the speed is about what the stars weigh. There is no room for dark matter.",
        )
      : tr(
          `Det trengs ${fmt.format(ratio)} ganger mer masse enn stjernene. Resten må være mørk materie, som i en vanlig galakse.`,
          `It takes ${fmt.format(ratio)} times more mass than the stars. The rest must be dark matter, as in a normal galaxy.`,
        );
  return `${speedsSvg(sigma)}<table class="travel">
    <tr><td>${tr("Spredning i fart", "Spread in speed")}</td><td>${fmt.format(sigma)} km/s</td></tr>
    <tr><td>${tr("Masse fra farten", "Mass from the speed")}</td><td>${fmt.format(mass / 1e8)} ${tr("× 10⁸ soler", "× 10⁸ suns")}</td></tr>
    <tr><td>${tr("Masse i stjernene", "Mass in the stars")}</td><td>${fmt.format(DF2_STARS / 1e8)} ${tr("× 10⁸ soler", "× 10⁸ suns")}</td></tr></table>
    <p class="note">${verdict}</p>`;
}

/** The box. */
export function noDarkHtml(sigma: number): string {
  return `<div class="kicker spaced">${tr("Galakser uten mørk materie", "Galaxies without dark matter")}</div>
    <p class="muted">${tr(
      `I 2018 målte de farten til ti kulehoper i den svake galaksen NGC 1052-DF2. De beveget seg nesten ikke, rundt ${fmt.format(DF2_SIGMA)} km/s. Dra og se hva farten sier om vekta.`,
      `In 2018 they measured the speeds of ten globular clusters in the faint galaxy NGC 1052-DF2. They hardly moved, about ${fmt.format(DF2_SIGMA)} km/s. Drag and see what the speed says about the weight.`,
    )}</p>
    <label class="roche-slider"><span>${tr(`Målt: ${fmt.format(DF2_SIGMA)} km/s. Vanlig: ${NORMAL_SIGMA} km/s`, `Measured: ${fmt.format(DF2_SIGMA)} km/s. Normal: ${NORMAL_SIGMA} km/s`)}</span><input type="range" min="3" max="45" step="0.5" value="${sigma}" data-no-dark/></label>
    <div data-no-dark-out>${noDarkOut(sigma)}</div>
    <p class="note">${tr(
      "Rart nok styrker dette teorien om mørk materie: var det tyngdeloven som var annerledes, skulle alle galakser merke det. Noen mente avstanden var feil, men nye målinger holder fast på den. En forklaring fra 2022 er at to dverggalakser krasjet, og at den mørke materien fortsatte mens gassen stoppet opp og laget nye galakser uten.",
      "Oddly, this backs the idea of dark matter: if it were the law of gravity that was different, every galaxy would feel it. Some thought the distance was wrong, but new measurements hold to it. One explanation from 2022 is that two dwarf galaxies crashed, and the dark matter went on while the gas stopped and made new galaxies without it.",
    )}</p>`;
}
