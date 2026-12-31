/* ORBIT, theme: the distance ladder, the exercise «The photons that come back». A laser pulse
   to the reflectors on the Moon holds about 3 · 10¹⁷ photons, and on a good night one or two
   of them come back to the telescope. Where do the others go? The numbers follow APOLLO, the
   lunar laser at Apache Point in New Mexico. */

const PLANCK = 6.626e-34;
const LIGHT = 2.998e8;
const MOON_M = 3.844e8;
/** One pulse: 115 millijoules of green light at 532 nm. */
const PULSE_J = 0.115;
const WAVELENGTH_M = 532e-9;
/** Each corner cube on the Apollo reflectors is 3.8 cm across. */
const CUBE_M = 0.038;
/** Air both ways, mirrors, filters and the detector: about 1 in 1000 gets through it all. */
export const THROUGH = 1e-3;
export const PULSES_PER_SECOND = 20;
/** Out and back to the Moon, in seconds. */
export const ROUND_TRIP_S = (2 * MOON_M) / LIGHT;

export const REFLECTORS = {
  apollo11: { cubes: 100 },
  apollo15: { cubes: 300 },
} as const;

export const photonsPerPulse = (): number => (PULSE_J * WAVELENGTH_M) / (PLANCK * LIGHT);

/** The air smears the beam: the spot on the Moon (km) for a seeing of so many arcseconds. */
export const spotKm = (seeingArcsec: number): number =>
  ((seeingArcsec / 3600) * (Math.PI / 180) * MOON_M) / 1000;

/** Diffraction from each small cube spreads the way back: the spot on the Earth (km). */
export const returnSpotKm = (): number => ((2.44 * WAVELENGTH_M) / CUBE_M) * (MOON_M / 1000);

const disc = (diameter: number) => Math.PI * (diameter / 2) ** 2;

/** The photons left at each step of one pulse: sent, at the reflector, at the telescope, counted. */
export function funnel(seeingArcsec: number, cubes: number, telescopeM: number): number[] {
  const sent = photonsPerPulse();
  const atReflector =
    sent * Math.min(1, (cubes * disc(CUBE_M)) / disc(spotKm(seeingArcsec) * 1000));
  const atTelescope = atReflector * (disc(telescopeM) / disc(returnSpotKm() * 1000));
  return [sent, atReflector, atTelescope, atTelescope * THROUGH];
}

/** A random count with the given mean (Poisson), from a random source in [0, 1). */
export function poisson(mean: number, random: () => number = Math.random): number {
  if (mean > 400) {
    const u = 1 - random();
    const v = random();
    const normal = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return Math.max(0, Math.round(mean + Math.sqrt(mean) * normal));
  }
  const limit = Math.exp(-mean);
  let k = 0;
  let p = random();
  while (p > limit) {
    k += 1;
    p *= random();
  }
  return k;
}
