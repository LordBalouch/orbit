/* ORBIT level 2: where the planets and small bodies are, from Keplerian elements.

   Planets: JPL's "Approximate Positions of the Planets", Table 1 (Standish), valid 1800-2050.
   Small bodies: osculating elements from the JPL Small-Body Database, moved along a fixed
   ellipse from their epoch (two-body motion, no pull from the planets).
   Output: heliocentric ecliptic J2000 coordinates in AU (x towards the vernal equinox, z north
   of the ecliptic). The tests compare this file with vectors from JPL Horizons. */

import type { Moon, Spacecraft } from "./data.ts";

export type Vector = [number, number, number];

export const J2000 = 2451545.0;
export const DEG = Math.PI / 180;
/** Mean motion of a body with semi-major axis 1 AU, degrees per day (Gauss' constant). */
export const K_DEG = 0.9856076686;
const KM_AU = 1 / 149597870.7;

export const jdOf = (ms: number): number => ms / 86400000 + 2440587.5;
export const msOf = (jd: number): number => (jd - 2440587.5) * 86400000;

/** Eccentric anomaly E from mean anomaly M (radians): Newton's method, as JPL describes. */
export function eccentricAnomaly(meanAnomaly: number, e: number): number {
  const M = (((meanAnomaly % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-12) break;
  }
  return E;
}

/** Position from a, e, i, node (Ω), argument of perihelion (ω) and mean anomaly, angles in
    degrees. Returns [x, y, z] in AU. */
export function position(
  a: number,
  e: number,
  i: number,
  node: number,
  peri: number,
  M: number,
  out: Vector = [0, 0, 0],
): Vector {
  const E = eccentricAnomaly(M * DEG, e);
  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(peri * DEG);
  const sw = Math.sin(peri * DEG);
  const cO = Math.cos(node * DEG);
  const sO = Math.sin(node * DEG);
  const ci = Math.cos(i * DEG);
  const si = Math.sin(i * DEG);
  out[0] = (cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp;
  out[1] = (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp;
  out[2] = sw * si * xp + cw * si * yp;
  return out;
}

export interface Elements {
  a: number;
  e: number;
  i: number;
  node: number;
  peri: number;
  M: number;
}

/** A planet's elements at Julian day jd, from its 12 numbers in Table 1 (a, e, I, L, long.peri,
    long.node and their rates per century). */
export function planetElements(el: readonly number[], jd: number): Elements {
  const T = (jd - J2000) / 36525;
  const [a, e, I, L, lp, ln] = [0, 1, 2, 3, 4, 5].map((k) => el[k] + el[k + 6] * T);
  return { a, e, i: I, node: ln, peri: lp - ln, M: L - lp };
}

export function planetPosition(el: readonly number[], jd: number, out?: Vector): Vector {
  const p = planetElements(el, jd);
  return position(p.a, p.e, p.i, p.node, p.peri, p.M, out);
}

/** A small body at Julian day jd; epoch is that of its elements, in days from J2000. */
export function smallBodyPosition(
  a: number,
  e: number,
  i: number,
  node: number,
  peri: number,
  ma: number,
  epoch: number,
  jd: number,
  out?: Vector,
): Vector {
  const M = ma + (K_DEG / a ** 1.5) * (jd - J2000 - epoch);
  return position(a, e, i, node, peri, M, out);
}

/** Orbital period in years, from the semi-major axis in AU (Kepler's third law). */
export const periodYears = (a: number): number => a ** 1.5;

/** A spacecraft at Julian day jd from its sampled trajectory: t (days from t0) and p (x, y, z
    per sample). Straight lines between samples; null outside the data. */
export function craftPosition(
  c: Pick<Spacecraft, "t0" | "t" | "p">,
  jd: number,
  out: Vector = [0, 0, 0],
): Vector | null {
  const d = jd - J2000 - c.t0;
  const { t } = c;
  if (d < 0 || d > t[t.length - 1]) return null;
  let lo = 0;
  let hi = t.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t[mid] <= d) lo = mid;
    else hi = mid;
  }
  const f = t[hi] === t[lo] ? 0 : (d - t[lo]) / (t[hi] - t[lo]);
  for (let k = 0; k < 3; k++) out[k] = c.p[lo * 3 + k] + (c.p[hi * 3 + k] - c.p[lo * 3 + k]) * f;
  return out;
}

/** Our Moon is pulled so hard by the Sun that five samples a year are not enough. Here it comes
    from the low-precision series of the Astronomical Almanac (good to about 0.3 degrees), as
    seen from the centre of the Earth, turned from the equinox of date back to J2000. */
export function lunarPosition(jd: number, out: Vector = [0, 0, 0]): Vector {
  const T = (jd - J2000) / 36525;
  const s = (a: number, b: number) => Math.sin((a + b * T) * DEG);
  const c = (a: number, b: number) => Math.cos((a + b * T) * DEG);
  const lon =
    218.32 +
    481267.881 * T +
    6.29 * s(135.0, 477198.87) -
    1.27 * s(259.3, -413335.36) +
    0.66 * s(235.7, 890534.22) +
    0.21 * s(269.9, 954397.74) -
    0.19 * s(357.5, 35999.05) -
    0.11 * s(186.5, 966404.03) -
    1.3972 * T;
  const lat =
    5.13 * s(93.3, 483202.02) +
    0.28 * s(228.2, 960400.89) -
    0.28 * s(318.3, 6003.15) -
    0.17 * s(217.6, -407332.21);
  const parallax =
    0.9508 +
    0.0518 * c(135.0, 477198.87) +
    0.0095 * c(259.3, -413335.36) +
    0.0078 * c(235.7, 890534.22) +
    0.0028 * c(269.9, 954397.74);
  const r = (6378.14 / Math.sin(parallax * DEG)) * KM_AU;
  out[0] = r * Math.cos(lat * DEG) * Math.cos(lon * DEG);
  out[1] = r * Math.cos(lat * DEG) * Math.sin(lon * DEG);
  out[2] = r * Math.sin(lat * DEG);
  return out;
}

/** A moon relative to its planet (ecliptic J2000, AU) at Julian day jd. Its orbit is sampled
    from JPL Horizons five times a year (osculating elements, angles made continuous); in between
    the elements are interpolated, the mean longitude linearly, so the moon goes round at the
    rate between the two samples. */
export function moonPosition(m: Moon, jd: number, out: Vector = [0, 0, 0]): Vector {
  if (m.code === 301) return lunarPosition(jd, out);
  const x = (jd - J2000 - m.t0) / m.dt;
  const k = Math.max(0, Math.min(m.l.length - 2, Math.floor(x)));
  const f = x - k;
  const at = (v: readonly number[]) => v[k] + (v[k + 1] - v[k]) * f;
  const om = at(m.om);
  const w = at(m.w);
  return position(at(m.a) * KM_AU, at(m.e), at(m.i), om, w, at(m.l) - om - w, out);
}
