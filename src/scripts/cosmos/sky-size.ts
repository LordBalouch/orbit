/* ORBIT level 5: «Hopen på himmelen». How large a cluster looks: the radius r₅₀₀, inside which
   the mean density is 500 times the critical density of the universe at that time, follows from
   the catalogue's mass M₅₀₀; twice that over the angular-diameter distance is the width on the
   sky, set beside the full Moon (0.52°). The declination gives how high it climbs over Oslo
   (90° − |59.9° − δ|). The galaxies reach further out than r₅₀₀, so the cluster is larger than
   this on a deep picture. */

import { LOCALE, tr } from "../shared/language.ts";
import { DARK_ENERGY, HUBBLE, MATTER } from "./cosmology.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const MOON = 0.52;
const OSLO = 59.9;
/** Critical density today for H0 in km/s/Mpc, solar masses per Mpc³. */
const CRITICAL = 2.775e11 * (HUBBLE / 100) ** 2;

/** r₅₀₀ (Mpc) for M₅₀₀ in 10¹⁴ solar masses at redshift z. */
export function r500Of(mass: number, z: number): number {
  const rho = CRITICAL * (MATTER * (1 + z) ** 3 + DARK_ENERGY);
  return Math.cbrt((3 * mass * 1e14) / (4 * Math.PI * 500 * rho));
}

/** Width on the sky (degrees) of a cluster with radius r Mpc at comoving distance d Mpc. */
export const widthOnSky = (r: number, d: number, z: number): number =>
  ((2 * r * (1 + z)) / d) * (180 / Math.PI);

/** How high (degrees) a declination climbs over Oslo; negative when it never rises. */
export const highestOverOslo = (dec: number): number => 90 - Math.abs(OSLO - dec);

/** The box in the panel of a cluster with a measured mass. */
export function skySizeHtml(width: number, dec: number): string {
  const moons = width / MOON;
  const big = Math.max(width, MOON);
  const scale = 52 / (big / 2);
  const high = highestOverOslo(dec);
  return `<div class="kicker spaced">${tr("Hopen på himmelen", "The cluster in the sky")}</div>
    <svg class="sk-pic" viewBox="0 0 260 128" role="img" aria-label="${tr("Hopen og fullmånen i samme målestokk", "The cluster and the full Moon to the same scale")}">
      <circle class="sk-cluster" cx="80" cy="58" r="${Math.max(0.8, (width / 2) * scale).toFixed(1)}"/>
      <circle class="sk-moon" cx="196" cy="58" r="${Math.max(0.8, (MOON / 2) * scale).toFixed(1)}"/>
      <text class="sk-label" x="80" y="125" text-anchor="middle">${tr("hopen", "the cluster")}</text>
      <text class="sk-label" x="196" y="125" text-anchor="middle">${tr("fullmånen", "the full Moon")}</text>
    </svg>
    <p>${tr(
      `Hopen er ${fmt1.format(width)}° bred på himmelen, ${moons >= 1 ? `like bred som ${fmt1.format(moons)} fullmåner side om side` : `${fmt.format(1 / moons)} ganger smalere enn fullmånen`}. ${high > 0 ? `Fra Oslo står den høyest ${fmt.format(high)}° over horisonten.` : "Fra Oslo kommer den aldri over horisonten."} Men den er altfor svak for øyet: det trengs et teleskop og lang eksponering.`,
      `The cluster is ${fmt1.format(width)}° wide in the sky, ${moons >= 1 ? `as wide as ${fmt1.format(moons)} full Moons side by side` : `${fmt.format(1 / moons)} times narrower than the full Moon`}. ${high > 0 ? `From Oslo it climbs at most ${fmt.format(high)}° above the horizon.` : "From Oslo it never rises above the horizon."} But it is far too faint for the eye: it takes a telescope and a long exposure.`,
    )}</p>
    <p class="note">${tr(
      "Bredden er to ganger r<sub>500</sub>, regnet fra massen i katalogen. Galaksene når lenger ut, så på et dypt bilde er hopen større.",
      "The width is twice r<sub>500</sub>, worked out from the mass in the catalogue. The galaxies reach further out, so on a deep picture the cluster is larger.",
    )}</p>`;
}
