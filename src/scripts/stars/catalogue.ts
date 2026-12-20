/* ORBIT level 3: the stars and planets as the page uses them, unpacked from the files. */

import type { Exoplanets, StarMeta } from "./data.ts";
import { KMS_PC_YR } from "./scene.ts";

export const LY_PER_PC = 3.261563777;
/** The year Gaia's positions are for. */
export const EPOCH = 2016.0;

/** One column per quantity, one row per star, nearest first. */
export interface StarColumns {
  n: number;
  /** Galactic parsecs at the epoch, 3 per star. */
  position: Float32Array;
  /** km/s, 3 per star. */
  velocity: Float32Array;
  /** Absolute G magnitude, and colour BP-RP. */
  magnitude: Float32Array;
  colour: Float32Array;
  flags: Uint8Array;
  /** Parsecs from the Sun at the epoch. */
  distance: Float32Array;
  /** km/s relative to the Sun, NaN when the radial velocity is not known. */
  speed: Float32Array;
  /** An index in STAR_TYPES. */
  type: Uint8Array;
  /** Within 100 parsecs, and in the colour-magnitude diagram (Gaia's own colours). */
  inSample: Uint8Array;
  inHr: Uint8Array;
}

export function unpackStars(meta: StarMeta, buffer: ArrayBuffer): StarColumns {
  const { n, layout, flags: bits } = meta;
  const velocity16 = new Int16Array(buffer, layout.velocity.offset, n * 3);
  const magnitude16 = new Int16Array(buffer, layout.magnitude.offset, n);
  const colour16 = new Int16Array(buffer, layout.colour.offset, n);
  const S: StarColumns = {
    n,
    position: new Float32Array(buffer, layout.position.offset, n * 3),
    velocity: Float32Array.from(velocity16, (v) => v / 50),
    magnitude: Float32Array.from(magnitude16, (m) => m / 1000),
    colour: Float32Array.from(colour16, (c) => c / 1000),
    flags: new Uint8Array(buffer, layout.flags.offset, n),
    distance: new Float32Array(n),
    speed: new Float32Array(n),
    type: new Uint8Array(n),
    inSample: new Uint8Array(n),
    inHr: new Uint8Array(n),
  };
  const { position: p, velocity: v, flags } = S;
  for (let i = 0; i < n; i++) {
    S.distance[i] = Math.hypot(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    S.speed[i] =
      flags[i] & bits.radialVelocity ? Math.hypot(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]) : NaN;
    S.type[i] = flags[i] & 7;
    S.inSample[i] = flags[i] & bits.outside ? 0 : 1;
    S.inHr[i] = S.inSample[i] && !(flags[i] & bits.hipparcos) ? 1 : 0;
  }
  return S;
}

/** Where star i is in a year counted from the epoch, galactic parsecs. */
export function starAt(S: StarColumns, i: number, years: number, out = [0, 0, 0]): number[] {
  const k = years * KMS_PC_YR;
  for (let c = 0; c < 3; c++) out[c] = S.position[i * 3 + c] + S.velocity[i * 3 + c] * k;
  return out;
}

/** Closest approach to the Sun, with straight-line motion (good for a few hundred thousand
    years): the year and the distance in parsecs. */
export function closestApproach(
  S: StarColumns,
  i: number,
): { year: number; distance: number } | null {
  const p = [0, 1, 2].map((c) => S.position[i * 3 + c]);
  const v = [0, 1, 2].map((c) => S.velocity[i * 3 + c] * KMS_PC_YR);
  const vv = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
  if (!vv) return null;
  const t = -(p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / vv;
  return {
    year: EPOCH + t,
    distance: Math.hypot(p[0] + v[0] * t, p[1] + v[1] * t, p[2] + v[2] * t),
  };
}

export type Systems = Exoplanets["systems"];
export type Planets = Exoplanets["planets"] & { n: number };

/** The planets of each system, and the system of each star that has planets. */
export function linkPlanets(systems: Systems, planets: Planets) {
  const planetsOf: number[][] = systems.name.map(() => []);
  for (let i = 0; i < planets.n; i++) planetsOf[planets.system[i]].push(i);
  const systemOfStar = new Map<number, number>();
  systems.star.forEach((star, k) => {
    if (star >= 0) systemOfStar.set(star, k);
  });
  return { planetsOf, systemOfStar };
}

/** The position of a system, galactic parsecs, or null when its distance is not known. */
export function systemAt(systems: Systems, k: number, out = [0, 0, 0]): number[] | null {
  const [x, y, z] = [systems.x[k], systems.y[k], systems.z[k]];
  if (x === null || y === null || z === null) return null;
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return out;
}
