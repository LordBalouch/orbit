/* ORBIT, theme: the distance ladder. The sums behind each rung, with no drawing, so they can be
   tested on their own: how a laser pulse, a parallax, a Cepheid, a supernova and a redshift each
   turn into a distance. Distances are in light years unless the name says otherwise. */

import { LIGHT_SPEED_KMS } from "../cosmos/cosmology.ts";
import type { Bilingual } from "../shared/pages.ts";

export const LIGHT_YEAR_KM = 9.4607304725808e12;
export const PARSEC_LY = 3.261563777;
export const AU_KM = 149597870.7;
export const EARTH_RADIUS_KM = 6371;
export const MOON_RADIUS_KM = 1737.4;

// Rung 0: antiquity. Eratosthenes: the Sun is straight overhead at Syene while a stick at
// Alexandria, 5,000 stadia north, casts a shadow at an angle. That angle is the share of the
// whole circle between the towns. Aristarchus: at half Moon the Earth, Moon and Sun make a
// right angle at the Moon, so the angle at the Earth between them gives how much further the
// Sun is.
const SYENE_ALEXANDRIA_STADIA = 5000;
/** One stadion, if it was the Egyptian one of 157.5 m. How long it really was is uncertain. */
export const STADION_KM = 0.1575;
export const circumferenceStadia = (shadowDeg: number): number =>
  (SYENE_ALEXANDRIA_STADIA * 360) / shadowDeg;
export const sunOverMoon = (halfMoonDeg: number): number =>
  1 / Math.cos((halfMoonDeg * Math.PI) / 180);
/** What Aristarchus measured, and the true angle. */
export const ARISTARCHUS_DEG = 87;
export const TRUE_HALF_MOON_DEG = 89.853;

// The transit of Venus (Halley's method). Two observers far apart on the Earth see Venus
// cross the Sun along two chords. Venus is 1 − 0.723 AU from us at the transit and the Sun 1 AU,
// so the chords seem apart by (baseline / AU) × (1 / 0.277 − 1), and the gap gives the AU.
const VENUS_ORBIT_AU = 0.7233;
const ARCSEC_PER_RADIAN = 206264.8;
const TRANSIT_FACTOR = 1 / (1 - VENUS_ORBIT_AU) - 1;
/** The baseline between the two observers as seen from the Sun, simplified (km). */
const TRANSIT_BASELINE_KM = 10000;
export const chordGapArcsec = (auKm: number, baselineKm = TRANSIT_BASELINE_KM): number =>
  (baselineKm / auKm) * TRANSIT_FACTOR * ARCSEC_PER_RADIAN;
export const auFromGap = (gapArcsec: number, baselineKm = TRANSIT_BASELINE_KM): number =>
  (baselineKm * TRANSIT_FACTOR * ARCSEC_PER_RADIAN) / gapArcsec;
/** Encke's distance to the Sun (1824) from the transits of 1761 and 1769 (km). */
export const ENCKE_AU_KM = 153.3e6;

// Rung 1: a pulse of light out and back. The time there and back gives the distance.
export const echoKm = (seconds: number): number => (LIGHT_SPEED_KMS * seconds) / 2;
export const echoSeconds = (km: number): number => (2 * km) / LIGHT_SPEED_KMS;

// Rung 2: parallax. A star d light years away seems to move ±p arc seconds as the Earth goes
// round the Sun (1 AU to each side), and one parsec is the distance where p is 1″.
export const parallaxArcsec = (ly: number): number => PARSEC_LY / ly;
/** How far away (km) a coin 2 cm across must be to look as small as an angle. */
export const coinKm = (arcsec: number, coinM = 0.02): number =>
  coinM / ((arcsec / 3600) * (Math.PI / 180)) / 1000;

// Magnitudes: 5 steps is a factor of 100 in brightness, and the distance modulus links the
// brightness seen (m) to the true one (M, as seen from 10 parsecs).
export const distanceLy = (m: number, M: number): number => 10 ** ((m - M + 5) / 5) * PARSEC_LY;
export const apparentMagnitude = (M: number, ly: number): number =>
  M + 5 * Math.log10(ly / PARSEC_LY) - 5;
export const sunsOf = (M: number): number => 10 ** (-0.4 * (M - 4.83));

// Rung 3: Henrietta Leavitt's law. The slower a Cepheid pulses, the brighter it is. Visual
// band, calibrated with Hubble's parallaxes of nearby Cepheids (Benedict and others, 2007).
export const leavitt = (days: number): number => -2.43 * (Math.log10(days) - 1) - 4.05;
/** Edwin Hubble's Cepheid V1 in Andromeda (1923): 31.4 days, mean magnitude 19.1 seen from here. */
export const V1 = { days: 31.4, magnitude: 19.1 } as const;

/** Rung 4: a type Ia supernova peaks at about the same true brightness every time. */
export const SUPERNOVA_MAGNITUDE = -19.3;

// Rung 5: Hubble's law near us: the speed away (km/s) over H0 gives the distance (Mpc).
export const hubbleLy = (z: number, h0: number): number =>
  ((LIGHT_SPEED_KMS * z) / h0) * PARSEC_LY * 1e6;
/** Lines in a spectrum (nm, in the lab): stretched by 1 + z on the way. */
export const SPECTRAL_LINES = [
  { nm: 393.4, name: "Ca K" },
  { nm: 396.8, name: "Ca H" },
  { nm: 486.1, name: "Hβ" },
  { nm: 517.3, name: "Mg" },
  { nm: 589.3, name: "Na" },
  { nm: 656.3, name: "Hα" },
] as const;
export const shifted = (nm: number, z: number): number => nm * (1 + z);

/** How fast the universe grows today (km/s per Mpc, value and error): from the ladder (Riess
    and others, SH0ES 2022) and from the background radiation (Planck 2018). */
export const H0_LADDER = [73.0, 1.0] as const;
export const H0_PLANCK = [67.4, 0.5] as const;

export type RungKey =
  | "ancient"
  | "laser"
  | "transit"
  | "parallax"
  | "cepheids"
  | "supernovae"
  | "redshift"
  | "ruler";

interface Rung {
  key: RungKey;
  /** The nearest and furthest distance the method reaches (light years). */
  near: number;
  far: number;
  color: string;
  /** The level where it shows in ORBIT, and the link there. */
  level: number;
  href: string;
}

export const RUNGS: readonly Rung[] = [
  {
    key: "ancient",
    near: EARTH_RADIUS_KM / LIGHT_YEAR_KM,
    far: AU_KM / LIGHT_YEAR_KM,
    color: "#e7c98a",
    level: 1,
    href: "index.html",
  },
  {
    key: "laser",
    near: 3.8e-8,
    far: 3e-3,
    color: "#22d3ee",
    level: 2,
    href: `solar-system.html#select=Moon&landing=apollo-15`,
  },
  {
    key: "transit",
    near: (0.277 * AU_KM) / LIGHT_YEAR_KM,
    far: 3.2e-3,
    color: "#86efac",
    level: 2,
    href: "solar-system.html#select=Venus",
  },
  {
    key: "parallax",
    near: 4,
    far: 3e4,
    color: "#a5f3fc",
    level: 3,
    href: `stars.html#select=${encodeURIComponent("Proxima Centauri")}`,
  },
  {
    key: "cepheids",
    near: 3e3,
    far: 1.3e8,
    color: "#fde68a",
    level: 4,
    href: `galaxies.html#select=${encodeURIComponent("Andromeda Galaxy")}`,
  },
  {
    key: "supernovae",
    near: 2e7,
    far: 1e10,
    color: "#fb923c",
    level: 6,
    href: `clusters.html#select=${encodeURIComponent("Coma Cluster")}`,
  },
  {
    key: "redshift",
    near: 3e7,
    far: 3.2e10,
    color: "#f472b6",
    level: 4,
    href: "galaxies.html#mode=survey",
  },
  {
    key: "ruler",
    near: 5e8,
    far: 4.6e10,
    color: "#c4b5fd",
    level: 7,
    href: "universe.html#select=cmb",
  },
];

/** Rung keys from before the site was in English, still found in old links. */
export const LEGACY_RUNG_KEYS: Readonly<Record<string, RungKey>> = {
  parallakse: "parallax",
  cefeider: "cepheids",
  supernovaer: "supernovae",
  rodforskyvning: "redshift",
  bakgrunnen: "ruler",
};

/** Things to measure against, on the ladder (light years). */
export const LANDMARKS: readonly (readonly [number, Bilingual])[] = [
  [EARTH_RADIUS_KM / LIGHT_YEAR_KM, ["Jorda", "The Earth"]],
  [384400 / LIGHT_YEAR_KM, ["Månen", "The Moon"]],
  [AU_KM / LIGHT_YEAR_KM, ["Sola", "The Sun"]],
  [(170 * AU_KM) / LIGHT_YEAR_KM, ["Voyager 1", "Voyager 1"]],
  [4.25, ["Proxima Centauri", "Proxima Centauri"]],
  [26700, ["Melkeveiens sentrum", "Centre of the Milky Way"]],
  [2.5e6, ["Andromeda", "Andromeda"]],
  [3.3e8, ["Comahopen", "Coma Cluster"]],
  [4.6e10, ["Bakgrunnsstrålingen", "Background radiation"]],
];
