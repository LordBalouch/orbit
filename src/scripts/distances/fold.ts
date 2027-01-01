/* ORBIT, theme: the distance ladder, the exercise «Find the period». Night by night, a Cepheid's
   brightness looks like noise, because the nights fall at random in its cycle. Fold the nights
   with the right period and they line up into one curve: a quick rise and a slow fade. The
   measurements are simulated from the light curve of Hubble's V1 in Andromeda (31.4 days, mean
   magnitude 19.1), with the scatter of a photographic plate. The sums, with no page. */

import { V1, distanceLy, leavitt } from "./ladder.ts";

/** How far V1 swings either side of its mean (magnitudes), and the scatter of a plate. */
const SWING = 0.55;
const SCATTER = 0.07;
/** The share of the cycle spent getting brighter. */
const RISE = 0.25;

/** V1's magnitude at a phase 0–1 (0 is brightest): a slow fade, then a quick rise. Smaller
    magnitudes are brighter. */
export function curve(phase: number): number {
  const p = phase - Math.floor(phase);
  const fade = 1 - RISE;
  const x = p < fade ? p / fade : 1 - (p - fade) / RISE;
  // ease the corners so the curve is smooth at the top and bottom
  const eased = (1 - Math.cos(Math.PI * x)) / 2;
  return V1.magnitude - SWING + 2 * SWING * (0.7 * x + 0.3 * eased);
}

/** A small seeded random source, so the nights are the same on every visit. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Night {
  day: number;
  magnitude: number;
}

/** The nights, spread over half a year with gaps for the Moon and the weather. */
export function nights(count = 44, seed = 1923): Night[] {
  const random = seeded(seed);
  const out: Night[] = [];
  const offset = random();
  const days = Array.from({ length: count }, () => Math.round(random() * 180)).sort(
    (x, z) => x - z,
  );
  for (const day of days) {
    const noise =
      Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()) * SCATTER;
    out.push({ day, magnitude: curve(day / V1.days + offset) + noise });
  }
  return out;
}

export const phaseOf = (day: number, period: number): number => (day / period) % 1;

/** How badly the nights line up when folded with a period: sort them by phase, and add up the
    squared jumps in magnitude from one to the next. Small is good. */
export function scatter(list: readonly Night[], period: number): number {
  const sorted = list
    .map((n) => ({ p: phaseOf(n.day, period), m: n.magnitude }))
    .sort((a, b) => a.p - b.p);
  let sum = 0;
  for (let k = 0; k < sorted.length; k++) {
    const next = sorted[(k + 1) % sorted.length];
    sum += (next.m - sorted[k].m) ** 2;
  }
  return sum / sorted.length;
}

/** The distance from a period (light years), with Leavitt's law and V1's mean magnitude. */
export const distanceFromPeriod = (days: number): number => distanceLy(V1.magnitude, leavitt(days));
