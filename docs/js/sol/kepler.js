/* ORBIT level 2: where the planets and small bodies are, from Keplerian elements.

   Planets: JPL's "Approximate Positions of the Planets", Table 1 (Standish), valid 1800-2050.
   Small bodies: osculating elements from the JPL Small-Body Database, moved along a fixed
   ellipse from their epoch (two-body motion, no pull from the planets).
   Output: heliocentric ecliptic J2000 coordinates in AU (x towards the vernal equinox, z north
   of the ecliptic). The tests compare this file with vectors from JPL Horizons. */

export const J2000 = 2451545.0;
export const DEG = Math.PI / 180;
// Mean motion of a body with semi-major axis 1 AU, degrees per day (Gauss' constant).
export const K_DEG = 0.9856076686;

export const jdOf = (ms) => ms / 86400000 + 2440587.5;
export const msOf = (jd) => (jd - 2440587.5) * 86400000;

// Eccentric anomaly E from mean anomaly M (radians): Newton's method, as JPL describes.
export function eccentricAnomaly(M, e) {
  M = ((M % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 30; k++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-12) break;
  }
  return E;
}

/* Position from a, e, i, node (Ω), argument of perihelion (ω) and mean anomaly, angles in
   degrees. Returns [x, y, z] in AU. */
export function position(a, e, i, node, peri, M, out = [0, 0, 0]) {
  const E = eccentricAnomaly(M * DEG, e);
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(peri * DEG), sw = Math.sin(peri * DEG);
  const cO = Math.cos(node * DEG), sO = Math.sin(node * DEG);
  const ci = Math.cos(i * DEG), si = Math.sin(i * DEG);
  out[0] = (cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp;
  out[1] = (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp;
  out[2] = sw * si * xp + cw * si * yp;
  return out;
}

/* A planet at Julian day jd, from its 12 numbers in Table 1 (a, e, I, L, long.peri, long.node
   and their rates per century). */
export function planetElements(el, jd) {
  const T = (jd - J2000) / 36525;
  const [a, e, I, L, lp, ln] = [0, 1, 2, 3, 4, 5].map((k) => el[k] + el[k + 6] * T);
  return { a, e, i: I, node: ln, peri: lp - ln, M: L - lp };
}
export function planetPosition(el, jd, out) {
  const p = planetElements(el, jd);
  return position(p.a, p.e, p.i, p.node, p.peri, p.M, out);
}

// A small body at Julian day jd; ep is its epoch in days from J2000.
export function smallBodyPosition(a, e, i, node, peri, ma, ep, jd, out) {
  const M = ma + (K_DEG / Math.pow(a, 1.5)) * (jd - J2000 - ep);
  return position(a, e, i, node, peri, M, out);
}

// Orbital period in years, from the semi-major axis in AU (Kepler's third law).
export const periodYears = (a) => Math.pow(a, 1.5);

/* A spacecraft at Julian day jd from its sampled trajectory: t (days from t0) and p (x, y, z
   per sample). Straight lines between samples; null outside the data. */
export function craftPosition(c, jd, out = [0, 0, 0]) {
  const d = jd - J2000 - c.t0;
  const t = c.t;
  if (d < 0 || d > t[t.length - 1]) return null;
  let lo = 0, hi = t.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t[mid] <= d) lo = mid;
    else hi = mid;
  }
  const f = t[hi] === t[lo] ? 0 : (d - t[lo]) / (t[hi] - t[lo]);
  for (let k = 0; k < 3; k++) out[k] = c.p[lo * 3 + k] + (c.p[hi * 3 + k] - c.p[lo * 3 + k]) * f;
  return out;
}
