/* ORBIT, theme: sizes. Size against mass: the mass of each thing, and the two edges every thing
   we know lies between. Above the black-hole line a thing that small and heavy would be a black
   hole; below the quantum line it is so light that quantum physics blurs it bigger than its size.
   The two lines meet at the Planck length. */

import { LOCALE, tr } from "../shared/language.ts";
import { superscript } from "./things.ts";

const G = 6.674e-11;
const C = 299792458;
const HBAR = 1.0546e-34;
const SUN = 1.989e30; // kg

/** The mass at which a thing `d` metres across is a black hole: its horizon is d wide. */
export const blackHoleMass = (d: number) => (d * C * C) / (4 * G);
/** The mass below which a thing `d` metres across is smaller than its own quantum blur (its
    reduced Compton wavelength). */
export const quantumMass = (d: number) => HBAR / (C * d);
/** The mass of a ball `d` across at a density, in kg/m³. */
export const ballMass = (d: number, density: number) => (density * Math.PI * d ** 3) / 6;
/** The horizon a mass would have if it were squeezed into a black hole, in metres across. */
export const horizonOf = (kg: number) => (4 * G * kg) / (C * C);

/** Mass in kg by key. Things without a mass of their own (a string, DNA, a hair, a pitch, a
    mountain, Norway) are left out. Regions have the mass inside them. Rounded where it is not
    well known: a flea, an ant, a piece of debris, the dinosaur asteroid, Arrokoth, galaxies with
    their dark matter, and the observable universe (ordinary and dark matter). */
export const MASS: Readonly<Record<string, number>> = {
  planck: 2.18e-8,
  electron: 9.109e-31,
  quark: 3.9e-30,
  proton: 1.673e-27,
  "gold-nucleus": 3.27e-25,
  hydrogen: 1.674e-27,
  water: 2.99e-26,
  buckyball: 1.196e-24,
  hemoglobin: 1.07e-22,
  virus: 1e-18,
  bacterium: 1e-15,
  "red-blood-cell": 1e-13,
  sand: 1.7e-7,
  flea: 4e-7,
  ant: 3e-6,
  "sugar-cube": 4e-3,
  debris: 1,
  person: 70,
  whale: 1.5e5,
  chelyabinsk: 1.2e7,
  iss: 4.2e5,
  starship: 5e6,
  eiffel: 1.01e7,
  apophis: 6.1e10,
  bennu: 7.33e10,
  "67p": 1e13,
  chicxulub: 1.4e15,
  "neutron-star": 2.8e30,
  phobos: 1.07e16,
  arrokoth: 7.5e14,
  ceres: 9.39e20,
  pluto: 1.303e22,
  moon: 7.342e22,
  mercury: 3.301e23,
  mars: 6.417e23,
  earth: 5.972e24,
  "sirius-b": 1.018 * SUN,
  neptune: 1.024e26,
  jupiter: 1.898e27,
  proxima: 0.122 * SUN,
  sun: SUN,
  "sgr-a": 4.3e6 * SUN,
  rigel: 21 * SUN,
  "earth-orbit": SUN,
  betelgeuse: 18 * SUN,
  "solar-system": 1.0014 * SUN,
  m87: 6.5e9 * SUN,
  "ton-618": 6.6e10 * SUN,
  lmc: 1.4e11 * SUN,
  "milky-way": 1.5e12 * SUN,
  andromeda: 1.2e12 * SUN,
  "local-group": 3e12 * SUN,
  laniakea: 1e17 * SUN,
  universe: 9.4e53,
};

const fmt = (digits: number) => new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: digits });

/** A mass in words: kg and tonnes for everyday sizes, powers of ten round them, and Suns for
    the heaviest. */
export function massText(kg: number): string {
  if (kg >= 1 && kg < 1e3) return `${fmt(2).format(kg)} kg`;
  if (kg >= 1e3 && kg < 1e6)
    return tr(`${fmt(2).format(kg / 1e3)} tonn`, `${fmt(2).format(kg / 1e3)} tonnes`);
  const e = Math.floor(Math.log10(kg));
  const m = kg / 10 ** e;
  const power = m >= 9.95 ? `10${superscript(e + 1)}` : `${fmt(2).format(m)} · 10${superscript(e)}`;
  const suns = kg / SUN;
  if (suns >= 0.05 && suns < 1e4) {
    const n = fmt(2).format(suns);
    return n === "1"
      ? tr(`${power} kg (1 sol)`, `${power} kg (1 Sun)`)
      : tr(`${power} kg (${n} soler)`, `${power} kg (${n} Suns)`);
  }
  if (suns >= 1e4)
    return tr(
      `${power} kg (${superscriptCount(suns)} soler)`,
      `${power} kg (${superscriptCount(suns)} Suns)`,
    );
  return `${power} kg`;
}

function superscriptCount(n: number): string {
  const e = Math.floor(Math.log10(n));
  const m = n / 10 ** e;
  return m >= 9.95 ? `10${superscript(e + 1)}` : `${fmt(2).format(m)} · 10${superscript(e)}`;
}
