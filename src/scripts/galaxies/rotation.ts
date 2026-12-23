/* ORBIT level 4: «Rotasjonskurven». How fast the stars of the Milky Way go round, measured, set
   against how fast they would go if only what we see were holding them. The measured curve is
   the fit from Gaia and APOGEE by Eilers et al. 2019, 5 to 25 kpc from the centre: almost flat,
   229 km/s at the Sun, falling 1.7 km/s per kpc. The visible mass is a bulge of 0.9·10¹⁰ suns
   and a disk of stars and gas of 5·10¹⁰ suns with a scale length of 2.6 kpc (Bland-Hawthorn &
   Gerhard 2016), counted as if it were round. A slider moves a star outwards. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const G = 4.30091e-6; // kpc (km/s)² per solar mass
const BULGE = 0.9e10;
const DISK = 5e10;
const SCALE = 2.6; // kpc
export const SUN = 8.122; // kpc, GRAVITY 2018
const NEAR = 5;
const FAR = 25;
const LY_PER_KPC = 3261.56;
const KM_PER_KPC = 3.0857e16;
const YEAR = 3.15576e7;

/** Measured speed round the centre at R kpc, km/s (Eilers et al. 2019). */
export const measured = (r: number): number => 229 - 1.7 * (r - SUN);

/** The visible mass inside R, in suns. */
export const visibleMass = (r: number): number =>
  BULGE + DISK * (1 - (1 + r / SCALE) * Math.exp(-r / SCALE));

/** The speed the visible mass alone would give. */
export const fromVisible = (r: number): number => Math.sqrt((G * visibleMass(r)) / r);

/** The mass the measured speed needs inside R, in suns. */
export const neededMass = (r: number): number => (measured(r) ** 2 * r) / G;

/** One lap at R, in millions of years. */
export const lapMyr = (r: number): number =>
  (2 * Math.PI * r * KM_PER_KPC) / measured(r) / YEAR / 1e6;

export const radiusOf = (s: number): number => NEAR + ((FAR - NEAR) * s) / 1000;
export const sliderOfRadius = (r: number): number => Math.round(((r - NEAR) / (FAR - NEAR)) * 1000);

// The picture: 300 × 150, speed 0–260 km/s up, 5–25 kpc across.
const W = 300;
const H = 150;
const PAD = 26;
const x = (r: number) => PAD + ((r - NEAR) / (FAR - NEAR)) * (W - PAD - 8);
const y = (v: number) => H - 18 - (v / 260) * (H - 30);
const path = (f: (r: number) => number) =>
  Array.from({ length: 41 }, (_, k) => NEAR + ((FAR - NEAR) * k) / 40)
    .map((r, k) => `${k ? "L" : "M"}${x(r).toFixed(1)},${y(f(r)).toFixed(1)}`)
    .join("");

function picture(r: number): string {
  const ticks = [5, 10, 15, 20, 25]
    .map(
      (t) =>
        `<text x="${x(t)}" y="${H - 4}" class="rc-tick" text-anchor="middle">${fmt.format((t * LY_PER_KPC) / 1000)}</text>`,
    )
    .join("");
  return `<svg class="rotation" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Rotasjonskurven", "The rotation curve")}">
    <path d="${path(measured)}" class="rc-measured"/><path d="${path(fromVisible)}" class="rc-visible"/>
    <line x1="${x(SUN)}" x2="${x(SUN)}" y1="${y(250)}" y2="${y(0)}" class="rc-sun"/>
    <text x="${x(SUN) + 3}" y="${y(250) + 8}" class="rc-tick">${tr("sola", "the Sun")}</text>
    <line x1="${x(r)}" x2="${x(r)}" y1="${y(measured(r))}" y2="${y(fromVisible(r))}" class="rc-gap"/>
    <circle cx="${x(r)}" cy="${y(measured(r))}" r="4" class="rc-star"/>
    <circle cx="${x(r)}" cy="${y(fromVisible(r))}" r="3" class="rc-ghost"/>
    <text x="${W - 8}" y="${y(measured(FAR)) - 6}" class="rc-label measured" text-anchor="end">${tr("målt", "measured")}</text>
    <text x="${W - 8}" y="${y(fromVisible(FAR)) + 14}" class="rc-label visible" text-anchor="end">${tr("bare det vi ser", "only what we see")}</text>
    ${ticks}${[100, 200].map((v) => `<text x="${PAD - 4}" y="${y(v) + 3}" class="rc-tick" text-anchor="end">${v}</text>`).join("")}<text x="${PAD}" y="10" class="rc-tick">km/s</text></svg>`;
}

/** The part that changes with the slider. */
export function rotationOut(r: number): string {
  const ratio = neededMass(r) / visibleMass(r);
  return `${picture(r)}<table class="travel">
    <tr><td>${tr("Fra sentrum", "From the centre")}</td><td>${fmt.format(Math.round((r * LY_PER_KPC) / 100) * 100)} ${tr("lysår", "light years")}</td></tr>
    <tr><td>${tr("Målt fart", "Measured speed")}</td><td>${fmt.format(measured(r))} km/s</td></tr>
    <tr><td>${tr("Med bare det vi ser", "With only what we see")}</td><td>${fmt.format(fromVisible(r))} km/s</td></tr>
    <tr><td>${tr("Én runde", "One lap")}</td><td>${fmt.format(lapMyr(r))} ${tr("millioner år", "million years")}</td></tr>
    <tr><td>${tr("Massen som trengs", "Mass needed")}</td><td>${fmt1.format(ratio)} × ${tr("det vi ser", "what we see")}</td></tr></table>`;
}

/** The box. */
export function rotationHtml(r: number): string {
  return `<div class="kicker spaced">${tr("Rotasjonskurven", "The rotation curve")}</div>
    <p class="muted">${tr(
      "Hvis bare stjernene og gassen vi ser holdt Melkeveien sammen, skulle stjernene langt ute gå tregere, slik Neptun går tregere enn jorda. Gaia har målt at de ikke gjør det. Dra en stjerne utover og se gapet vokse: det er den mørke materien.",
      "If only the stars and gas we see held the Milky Way together, stars far out should go slower, just as Neptune goes slower than the Earth. Gaia has measured that they do not. Drag a star outwards and watch the gap grow: that is the dark matter.",
    )}</p>
    <label class="roche-slider"><span>${tr("Stjernen fra sentrum", "The star from the centre")}</span><input type="range" min="0" max="1000" step="1" data-rotation value="${sliderOfRadius(r)}"/></label>
    <div data-rotation-out>${rotationOut(r)}</div>
    <p class="note">${tr(
      "Målt: Eilers mfl. 2019, fra Gaia og APOGEE, 16 000–82 000 lysår fra sentrum. Det synlige er en enkel modell: en bule og en skive med 5,9·10¹⁰ solmasser til sammen. Avstanden langs bunnen er i tusen lysår.",
      "Measured: Eilers et al. 2019, from Gaia and APOGEE, 16,000–82,000 light years from the centre. What we see is a simple model: a bulge and a disk of 5.9·10¹⁰ suns in all. The distance along the bottom is in thousands of light years.",
    )}</p>`;
}
