/* ORBIT level 5: «Bundet eller ikke?». Gravity can only hold a lump together against the dark
   energy out to a certain radius: R_max = (3GM / Λc²)^⅓ = (GM / (H₀² Ω_Λ))^⅓ (Pavlidou and
   Tomaras 2014). Inside it, the lump will stay together for ever; a lump larger than that is
   torn apart as the expansion speeds up. Groups and clusters are well inside; superclusters,
   Laniakea too, are not, so they are not real objects, only patterns that will fade. The masses
   and radii of the examples are rough. */

import { LOCALE, tr } from "../shared/language.ts";
import { DARK_ENERGY, HUBBLE } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
/** Mpc (km/s)² per solar mass. */
const G = 4.30091e-9;
const MLY = 3.26156;

/** The largest radius (Mpc) a mass (solar masses) can hold together for ever. */
export const maxRadius = (mass: number): number =>
  Math.cbrt((G * mass) / (HUBBLE ** 2 * DARK_ENERGY));

/** The mass a lump of radius r Mpc needs to stay together. */
export const massNeeded = (r: number): number => (r ** 3 * HUBBLE ** 2 * DARK_ENERGY) / G;

/** Sliders from 0 to 100 on log scales: mass 10¹¹–10¹⁸, radius 0.1–300 Mpc. */
export const massOf = (s: number): number => 10 ** (11 + (7 * s) / 100);
export const massSlider = (m: number): number => Math.round(((Math.log10(m) - 11) * 100) / 7);
export const radiusOf = (s: number): number => 0.1 * 3000 ** (s / 100);
export const radiusSlider = (r: number): number =>
  Math.round((Math.log(r / 0.1) * 100) / Math.log(3000));

/** Examples: name, mass (solar masses), radius (Mpc). */
export const LUMPS: readonly (readonly [string, string, number, number])[] = [
  ["Lokalgruppen", "The Local Group", 3e12, 0.8],
  ["Virgohopen", "The Virgo Cluster", 1.2e15, 2.2],
  ["Comahopen", "The Coma Cluster", 2e15, 3],
  ["Laniakea", "Laniakea", 1e17, 80],
];

const massText = (m: number) => {
  const e = Math.floor(Math.log10(m));
  return `${fmt1.format(m / 10 ** e)}·10<sup>${e}</sup> ${tr("solmasser", "solar masses")}`;
};
const lengthText = (r: number) =>
  r * MLY >= 10
    ? `${fmt.format(r * MLY)} ${tr("millioner lysår", "million light years")}`
    : `${fmt1.format(r * MLY)} ${tr("millioner lysår", "million light years")}`;

function picture(mass: number, r: number): string {
  const max = maxRadius(mass);
  const scale = 90 / Math.max(r, max);
  const bound = r <= max;
  return `<svg class="bd-pic" viewBox="0 0 220 210" role="img" aria-label="${tr("Klumpen og grensen", "The lump and the limit")}">
    <circle class="bd-limit" cx="110" cy="100" r="${(max * scale).toFixed(1)}"/>
    <circle class="${bound ? "bd-lump" : "bd-lump bd-torn"}" cx="110" cy="100" r="${(r * scale).toFixed(1)}"/>
    <text class="bd-label" x="110" y="206" text-anchor="middle">${tr("stiplet: grensen for å holde sammen", "dashed: the limit for holding together")}</text>
  </svg>`;
}

/** The live part. */
export function boundOut(mass: number, r: number): string {
  const max = maxRadius(mass);
  const bound = r <= max;
  return `${picture(mass, r)}
    <table class="travel">
      <tr><td>${tr("Masse", "Mass")}</td><td>${massText(mass)}</td></tr>
      <tr><td>${tr("Radius", "Radius")}</td><td>${lengthText(r)}</td></tr>
      <tr><td>${tr("Holder sammen ut til", "Holds together out to")}</td><td>${lengthText(max)}</td></tr>
    </table>
    <p class="${bound ? "muted" : "warn"}">${
      bound
        ? tr(
            `Bundet. Tyngden vinner, og klumpen holder sammen for alltid. Den kunne vært ${fmt1.format(max / r)} ganger så stor.`,
            `Bound. Gravity wins, and the lump holds together for ever. It could have been ${fmt1.format(max / r)} times as large.`,
          )
        : tr(
            `Ikke bundet. Den mørke energien river den fra hverandre. For å holde sammen måtte den veid ${fmt1.format(massNeeded(r) / mass)} ganger så mye.`,
            `Not bound. The dark energy tears it apart. To hold together it would have to weigh ${fmt1.format(massNeeded(r) / mass)} times as much.`,
          )
    }</p>`;
}

/** The box. */
export function boundHtml(mass: number, r: number): string {
  return `<div class="kicker spaced">${tr("Bundet eller ikke?", "Bound or not?")}</div>
    <p class="muted">${tr(
      "Tyngdekraften kan bare holde en klump sammen mot den mørke energien ut til en viss radius, og den grensen vokser med massen. Velg en klump, eller dra i massen og størrelsen.",
      "Gravity can only hold a lump together against the dark energy out to a certain radius, and that limit grows with the mass. Pick a lump, or drag the mass and the size.",
    )}</p>
    <div class="row life-presets">${LUMPS.map(
      ([no, en, m, rr], k) =>
        `<button type="button" class="btn ghost" data-act="bound" data-k="${k}" aria-pressed="${m === mass && rr === r}">${tr(no, en)}</button>`,
    ).join("")}</div>
    <label class="roche-slider">${tr("Masse", "Mass")}
      <input type="range" data-bound="mass" min="0" max="100" value="${massSlider(mass)}"/></label>
    <label class="roche-slider">${tr("Radius", "Radius")}
      <input type="range" data-bound="radius" min="0" max="100" value="${radiusSlider(r)}"/></label>
    <div data-bound-out>${boundOut(mass, r)}</div>
    <p class="note">${tr(
      "R<sub>max</sub> = (3GM/Λc²)<sup>⅓</sup> (Pavlidou og Tomaras 2014). Lokalgruppen, Virgo og Coma holder sammen. Laniakea gjør det ikke: om hundre milliarder år er den brutt opp i bundne øyer som flyr fra hverandre, og Lokalgruppen er alene. Massene og radiene er omtrentlige.",
      "R<sub>max</sub> = (3GM/Λc²)<sup>⅓</sup> (Pavlidou and Tomaras 2014). The Local Group, Virgo and Coma hold together. Laniakea does not: in a hundred billion years it has broken into bound islands flying apart, and the Local Group is alone. The masses and radii are rough.",
    )}</p>`;
}
