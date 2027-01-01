/* ORBIT, theme: the distance ladder, the exercise «Rømer and Io». Io goes round Jupiter every
   1.77 days and vanishes into Jupiter's shadow each time, like a clock in the sky. Ole Rømer saw
   in 1676 that the clock runs late when the Earth is far from Jupiter and early when it is near:
   the light needs time to cross the extra distance. The sums, with no page: the Earth and
   Jupiter on circles, starting at opposition (the Earth straight between the Sun and Jupiter). */

import { LIGHT_SPEED_KMS } from "../cosmos/cosmology.ts";
import { AU_KM } from "./ladder.ts";

const EARTH_YEAR_DAYS = 365.256;
const JUPITER_YEAR_DAYS = 4332.59;
const JUPITER_AU = 5.2044;
/** From one opposition to the next (days). */
export const SYNODIC_DAYS = 1 / (1 / EARTH_YEAR_DAYS - 1 / JUPITER_YEAR_DAYS);
/** Jupiter is lost in the Sun's glare when it is closer to it in the sky than this. */
const GLARE_DEG = 15;

/** Where the Earth and Jupiter are (AU, the Sun at the centre), some days after opposition. */
export function positions(days: number): { earth: [number, number]; jupiter: [number, number] } {
  const e = (2 * Math.PI * days) / EARTH_YEAR_DAYS;
  const j = (2 * Math.PI * days) / JUPITER_YEAR_DAYS;
  return {
    earth: [Math.cos(e), Math.sin(e)],
    jupiter: [JUPITER_AU * Math.cos(j), JUPITER_AU * Math.sin(j)],
  };
}

/** The distance from the Earth to Jupiter (AU). */
export function distanceAu(days: number): number {
  const { earth, jupiter } = positions(days);
  return Math.hypot(jupiter[0] - earth[0], jupiter[1] - earth[1]);
}

/** How far from the Sun Jupiter looks in our sky (degrees). */
export function elongationDeg(days: number): number {
  const { earth, jupiter } = positions(days);
  const toSun = [-earth[0], -earth[1]];
  const toJupiter = [jupiter[0] - earth[0], jupiter[1] - earth[1]];
  const cos =
    (toSun[0] * toJupiter[0] + toSun[1] * toJupiter[1]) /
    (Math.hypot(toSun[0], toSun[1]) * Math.hypot(toJupiter[0], toJupiter[1]));
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

export const visible = (days: number): boolean => elongationDeg(days) > GLARE_DEG;

/** How late Io vanishes, against a table made at opposition (seconds). */
export const delaySeconds = (days: number, auKm = AU_KM): number =>
  ((distanceAu(days) - distanceAu(0)) * auKm) / LIGHT_SPEED_KMS;

/** The speed of light from a delay and the extra distance the light went (km/s). */
export const speedFrom = (extraKm: number, delayS: number): number => extraKm / delayS;

/** Rømer: 22 minutes across the Earth's orbit. Huygens put it with Cassini's distance to the
    Sun from 1672 (about 138 million km) and got some 210,000 km/s. */
const ROMER_MINUTES = 22;
const CASSINI_AU_KM = 138e6;
export const huygensKms = (): number => speedFrom(2 * CASSINI_AU_KM, ROMER_MINUTES * 60);
