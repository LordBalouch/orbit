/* ORBIT level 4: «Mørk materie-briller». Every galaxy sits in a ball of dark matter, many times
   bigger and heavier than what shines. The stars are weighed from the light in the near infrared
   (K band), 0.6 suns per sun of light (McGaugh & Schombert 2014). The halo that goes with that
   much stars comes from abundance matching (Moster, Naab & White 2013, at z = 0), and its size
   is R200: the ball where the mean density is 200 times the critical density (H₀ = 70). */

import { LOCALE, tr } from "../shared/language.ts";

const K_SUN = 3.28; // the Sun's absolute K magnitude
const MASS_PER_LIGHT = 0.6;
// Moster et al. 2013, z = 0.
const M1 = Math.pow(10, 11.59);
const N = 0.0351;
const BETA = 1.376;
const GAMMA = 0.608;
const RHO_200 = 200 * 1.36e11; // suns per Mpc³

/** Stars in suns from the absolute K magnitude. */
export const starsOf = (absK: number): number =>
  MASS_PER_LIGHT * Math.pow(10, -0.4 * (absK - K_SUN));

/** The stellar mass that goes with a halo of mass M (Moster et al. 2013). */
const starsIn = (halo: number): number =>
  (2 * N * halo) / (Math.pow(halo / M1, -BETA) + Math.pow(halo / M1, GAMMA));

/** The halo mass for a given mass of stars, found by halving. */
export function haloOf(stars: number): number {
  let lo = 8;
  let hi = 15.5;
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2;
    if (starsIn(Math.pow(10, mid)) < stars) lo = mid;
    else hi = mid;
  }
  return Math.pow(10, (lo + hi) / 2);
}

/** R200 in Mpc. */
export const radiusOf = (halo: number): number => Math.cbrt((3 * halo) / (4 * Math.PI * RHO_200));

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const LY_PER_MPC = 3.26156e6;
/** The Milky Way's stars (Bland-Hawthorn & Gerhard 2016): it has no K magnitude from outside. */
export const MILKY_WAY_STARS = 5e10;

interface Halo {
  stars: number;
  halo: number;
  /** Mpc */
  r: number;
}

/** The halo of a galaxy with absolute K magnitude absK (or the stars given straight). */
export function haloFor(absK: number | null, stars?: number): Halo | null {
  const s = stars ?? (absK === null ? null : starsOf(absK));
  if (s === null) return null;
  const halo = haloOf(s);
  return { stars: s, halo, r: radiusOf(halo) };
}

const kly = (mpc: number) => `${fmt.format(Math.round((mpc * LY_PER_MPC) / 10_000) * 10)} 000`;

/** The box. */
export function haloesHtml(on: boolean, home: Halo, andromeda: Halo, apart: number): string {
  const row = (name: string, h: Halo) =>
    `<tr><td>${name}</td><td>${tr("rekker", "reaches")} ${kly(h.r)} ${tr("lysår ut", "light years out")} · ${fmt.format(h.halo / h.stars)} × ${tr("stjernene", "the stars")}</td></tr>`;
  const share = Math.round(((home.r + andromeda.r) / apart) * 100);
  return `<div class="kicker spaced">${tr("Mørk materie-briller", "Dark matter glasses")}</div>
    <p class="muted">${tr(
      "Hver galakse ligger inne i en kule av mørk materie, mange ganger større og tyngre enn det som lyser. Ta på brillene og se kulene rundt galaksene i nabolaget.",
      "Every galaxy sits inside a ball of dark matter, many times bigger and heavier than what shines. Put on the glasses and see the balls round the galaxies in the neighbourhood.",
    )}</p>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="haloes" aria-pressed="${on}">${on ? tr("Ta av brillene", "Take off the glasses") : tr("Ta på brillene", "Put on the glasses")}</button></div>
    <table class="travel">
      ${row(tr("Melkeveiens halo", "The Milky Way's halo"), home)}
      ${row(tr("Andromedas halo", "Andromeda's halo"), andromeda)}
      <tr><td>${tr("Mellom dem", "Between them")}</td><td>${kly(apart)} ${tr("lysår", "light years")}</td></tr></table>
    <p class="note">${tr(
      `De to haloene fyller ${share} % av avstanden mellom galaksene. Kantene er uklare, så de glir nesten over i hverandre.`,
      `The two haloes fill ${share}% of the distance between the galaxies. The edges are vague, so they almost run into each other.`,
    )}</p>
    <p class="note">${tr(
      "Stjernene er veid fra lyset i nær-infrarødt (0,6 solmasser per sol). Haloen som hører til så mye stjerner, er fra Moster mfl. 2013, og størrelsen er kula der tettheten er 200 ganger den kritiske. Usikkert med en faktor to.",
      "The stars are weighed from the light in the near infrared (0.6 suns per sun). The halo that goes with that many stars is from Moster et al. 2013, and the size is the ball where the density is 200 times the critical. Uncertain by a factor of two.",
    )}</p>`;
}
