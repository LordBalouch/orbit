/* ORBIT, theme: the distance ladder, the exercise «Stretch the supernovae». Type Ia supernovae
   are not all equally bright: the broad ones that fade slowly shine brighter than the narrow
   ones (Mark Phillips, 1993). Stretch each curve to the same width and shift it by the same
   rule, and they lie on top of each other, good to a few per cent. The sums, with no page:
   six simulated supernovae on a smooth template, with a little scatter of their own. */

import { SUPERNOVA_MAGNITUDE } from "./ladder.ts";

/** How much brighter (magnitudes) one unit more stretch makes a supernova. */
const ALPHA = 1.5;
/** The scatter left after the correction (magnitudes). */
const LEFT_OVER = [0.04, -0.06, 0.03, -0.02, 0.05, -0.03];
const STRETCHES = [0.8, 0.87, 0.93, 1, 1.07, 1.15];

/** The template: magnitudes below the peak, days from the peak (smaller is brighter). */
export function template(days: number): number {
  if (days < 0) return 1.6 * (days / 15) ** 2;
  // soften the start, so the curve turns over smoothly at the peak
  const soft = Math.sqrt(days * days + 16) - 4;
  return 2 * (1 - Math.exp(-soft / 18)) + 0.01 * soft;
}

interface Supernova {
  stretch: number;
  /** The true peak magnitude, as seen from 10 parsecs. */
  peak: number;
}

export const SUPERNOVAE: readonly Supernova[] = STRETCHES.map((stretch, k) => ({
  stretch,
  peak: SUPERNOVA_MAGNITUDE - ALPHA * (stretch - 1) + LEFT_OVER[k],
}));

/** A supernova's magnitude some days from its peak, corrected by a share 0–1: at 1 the time is
    divided by the stretch and the brightness moved back by the rule. */
export function magnitude(sn: Supernova, days: number, share: number): number {
  const width = sn.stretch ** (1 - share);
  const shift = share * ALPHA * (sn.stretch - 1);
  return sn.peak + shift + template(days / width);
}

/** The spread of the peaks (standard deviation, magnitudes) at a share of the correction. */
export function spread(share: number): number {
  const peaks = SUPERNOVAE.map((sn) => magnitude(sn, 0, share));
  const mean = peaks.reduce((a, b) => a + b, 0) / peaks.length;
  return Math.sqrt(peaks.reduce((a, b) => a + (b - mean) ** 2, 0) / peaks.length);
}

/** The error in distance a spread in brightness gives (a share, 0.1 is 10 %). */
export const distanceError = (magnitudes: number): number => 10 ** (0.2 * magnitudes) - 1;
