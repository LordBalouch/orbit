/* ORBIT, «Hva om?» on level 1: what if two big objects collided in orbit?

   The physics, without any drawing, so the tests can run it in Node.

   - How many pieces, how big and how fast they fly apart: NASA's standard breakup model for a
     catastrophic collision (Johnson et al. 2001), for pieces of 10 cm and more, the size that
     is tracked. The pieces are spread at random, from a fixed seed, so the picture is the same
     every time.
   - How the orbits turn: the Earth's bulge (J2) turns each orbit's plane and the orbit within
     it, a little differently for each piece. That is what spreads a cloud round the whole Earth.
   - How fast they fall: air drag in an exponential atmosphere (Vallado's table, average solar
     activity). Light pieces with a large area fall first. On its own that keeps the pieces up
     too long: of the 2009 collision's pieces, 30 % were still up after 17.85 years (726 of
     2,382 in the catalogue, December 2026), and the model gave 51 %. The drag is therefore
     multiplied by CALIBRATION, which makes the model give 30 % for that collision. The Sun's
     eleven-year cycle can still make it twice as fast or slow, so lifetimes are rough.

   Units: km, s, kg. Positions out are in Earth radii, in the inertial frame. */

export const MU = 398600.4418; // km³/s²
export const RE = 6378.137; // km
export const J2 = 1.08262668e-3;
const CD = 2.2; // drag coefficient
export const CALIBRATION = 2.3; // see above; kessler.test.ts checks it
const FLOOR = 100; // km: below this a piece burns up within hours

// Exponential atmosphere: base height (km), density there (kg/m³), scale height (km).
const ATM = [
  [0, 1.225, 7.249],
  [25, 3.899e-2, 6.349],
  [30, 1.774e-2, 6.682],
  [40, 3.972e-3, 7.554],
  [50, 1.057e-3, 8.382],
  [60, 3.206e-4, 7.714],
  [70, 8.77e-5, 6.549],
  [80, 1.905e-5, 5.799],
  [90, 3.396e-6, 5.382],
  [100, 5.297e-7, 5.877],
  [110, 9.661e-8, 7.263],
  [120, 2.438e-8, 9.473],
  [130, 8.484e-9, 12.636],
  [140, 3.845e-9, 16.149],
  [150, 2.07e-9, 22.523],
  [180, 5.464e-10, 29.74],
  [200, 2.789e-10, 37.105],
  [250, 7.248e-11, 45.546],
  [300, 2.418e-11, 53.628],
  [350, 9.518e-12, 53.298],
  [400, 3.725e-12, 58.515],
  [450, 1.585e-12, 60.828],
  [500, 6.967e-13, 63.822],
  [600, 1.454e-13, 71.835],
  [700, 3.614e-14, 88.667],
  [800, 1.17e-14, 124.64],
  [900, 5.245e-15, 181.05],
  [1000, 3.019e-15, 268],
];

export function density(h: number): number {
  let k = ATM.length - 1;
  while (k > 0 && ATM[k][0] > h) k--;
  const [h0, r0, H] = ATM[k];
  return r0 * Math.exp(-(h - h0) / H);
}

/* Time to fall from height h to FLOOR for a circular orbit with ballistic coefficient
   B = CD·A/m of 1 m²/kg. da/dt = −√(μa)·ρ·B, so the time for any B is this divided by B.
   Tabulated every km up to 4000 km. */
const TOP = 4000;
const FALL = (() => {
  const t = new Float64Array(TOP + 1);
  for (let h = FLOOR + 1; h <= TOP; h++) {
    const hm = h - 0.5;
    const rate = Math.sqrt(MU * 1e9 * (RE + hm) * 1e3) * density(hm); // m/s for B = 1
    t[h] = t[h - 1] + 1000 / rate;
  }
  return t;
})();
const fallTime = (h: number) => {
  if (h <= FLOOR) return 0;
  if (h >= TOP) return FALL[TOP];
  const k = Math.floor(h);
  return FALL[k] + (FALL[k + 1] - FALL[k]) * (h - k);
};
// The height after falling for time s (with B = 1): the inverse of fallTime.
function heightAt(s: number): number {
  if (s <= 0) return FLOOR;
  if (s >= FALL[TOP]) return TOP;
  let lo = FLOOR;
  let hi = TOP;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (FALL[mid] < s) lo = mid;
    else hi = mid;
  }
  return lo + (s - FALL[lo]) / (FALL[hi] - FALL[lo]);
}

// Lifetime (s) of a circular orbit at height h (km) with area-to-mass ratio am (m²/kg).
export const lifetime = (h: number, am: number): number => fallTime(h) / (CALIBRATION * CD * am);
// Height (km) after t seconds.
export const heightAfter = (h: number, am: number, t: number): number =>
  heightAt(fallTime(h) - CALIBRATION * CD * am * t);

// ---------- the collision ----------
const DEG = Math.PI / 180;
function rng(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

/* A circular orbit at height h and inclination inc that passes northwards through latitude lat
   at right ascension ra: position (km) and velocity (km/s). */
type Vector = [number, number, number];

export function crossing(
  h: number,
  inc: number,
  lat: number,
  ra: number,
): { r: Vector; v: Vector } {
  const r = RE + h,
    v = Math.sqrt(MU / r),
    i = inc * DEG;
  const u = Math.asin(Math.sin(lat * DEG) / Math.sin(i));
  const node = ra * DEG - Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u));
  const cO = Math.cos(node),
    sO = Math.sin(node),
    cu = Math.cos(u),
    su = Math.sin(u),
    ci = Math.cos(i),
    si = Math.sin(i);
  return {
    r: [r * (cO * cu - sO * su * ci), r * (sO * cu + cO * su * ci), r * su * si],
    v: [v * (-cO * su - sO * cu * ci), v * (-sO * su + cO * cu * ci), v * cu * si],
  };
}

// Orbital elements from position and velocity (km, km/s).
export interface Elements {
  a: number;
  e: number;
  inc: number;
  node: number;
  w: number;
  M: number;
}

export function elements(r: readonly number[], v: readonly number[]): Elements {
  const rr = Math.hypot(...r),
    vv = Math.hypot(...v);
  const hx = r[1] * v[2] - r[2] * v[1],
    hy = r[2] * v[0] - r[0] * v[2],
    hz = r[0] * v[1] - r[1] * v[0];
  const hh = Math.hypot(hx, hy, hz);
  const a = 1 / (2 / rr - (vv * vv) / MU);
  const rv = r[0] * v[0] + r[1] * v[1] + r[2] * v[2];
  const ev = r.map((x, k) => ((vv * vv - MU / rr) * x - rv * v[k]) / MU);
  const e = Math.hypot(...ev);
  const inc = Math.acos(hz / hh);
  const node = Math.atan2(hx, -hy);
  const nx = Math.cos(node),
    ny = Math.sin(node);
  // Argument of latitude, then perigee and the anomalies.
  const u = Math.atan2(r[2] / Math.sin(inc), r[0] * nx + r[1] * ny);
  let w = 0,
    nu = u;
  if (e > 1e-6) {
    nu = Math.atan2((rv * hh) / MU, (hh * hh) / MU - rr); // true anomaly
    w = u - nu;
  }
  const E = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan(nu / 2));
  const M = E - e * Math.sin(E);
  return { a, e, inc, node, w, M };
}

// How fast J2 turns the node and the perigee, and the mean motion (rad/s).
export function rates(a: number, e: number, inc: number): { node: number; w: number; M: number } {
  const n = Math.sqrt(MU / (a * a * a)),
    p = a * (1 - e * e),
    k = J2 * (RE / p) ** 2,
    c = Math.cos(inc);
  return {
    node: -1.5 * n * k * c,
    w: 0.75 * n * k * (5 * c * c - 1),
    M: n * (1 + 0.75 * k * Math.sqrt(1 - e * e) * (3 * c * c - 1)),
  };
}

/* Pieces of 10 cm and more from a catastrophic collision with total mass m (kg):
   N(>Lc) = 0.1·M^0.75·Lc^−1.71 (the standard breakup model). */
export const pieces = (m: number, lc = 0.1): number => Math.round(0.1 * m ** 0.75 * lc ** -1.71);

/* The collision. parents: [{ mass (kg), inc (°) }], both at height h (km), meeting going north
   through latitude lat at right ascension ra (°). Each piece follows the motion of the object
   it came from, plus a kick from the breakup. Returns typed arrays, one entry per piece. */
export interface Parent {
  mass: number;
  inc: number;
}

export interface Fragments {
  n: number;
  counts: number[];
  a: Float64Array;
  e: Float64Array;
  inc: Float64Array;
  node: Float64Array;
  w: Float64Array;
  M: Float64Array;
  dNode: Float64Array;
  dW: Float64Array;
  dM: Float64Array;
  am: Float64Array;
  dv: Float64Array;
  hDrag: Float64Array;
  life: Float64Array;
  parent: Uint8Array;
  speed: number;
}

export function collide({
  h,
  lat,
  ra,
  parents,
  seed = 2009,
}: {
  h: number;
  lat: number;
  ra: number;
  parents: readonly Parent[];
  seed?: number;
}): Fragments {
  const r = rng(seed);
  const total = parents.reduce((s, p) => s + p.mass, 0);
  const counts = parents.map((p) =>
    Math.round((pieces(total) * p.mass ** 0.75) / parents.reduce((s, q) => s + q.mass ** 0.75, 0)),
  );
  const n = counts.reduce((s, c) => s + c, 0);
  const out: Fragments = {
    speed: 0,
    n,
    counts,
    a: new Float64Array(n),
    e: new Float64Array(n),
    inc: new Float64Array(n),
    node: new Float64Array(n),
    w: new Float64Array(n),
    M: new Float64Array(n),
    dNode: new Float64Array(n),
    dW: new Float64Array(n),
    dM: new Float64Array(n),
    am: new Float64Array(n),
    dv: new Float64Array(n),
    hDrag: new Float64Array(n),
    life: new Float64Array(n),
    parent: new Uint8Array(n),
  };
  const start = parents.map((p) => crossing(h, p.inc, lat, ra));
  let k = 0;
  parents.forEach((p, j) => {
    for (let c = 0; c < counts[j]; c++, k++) {
      // Area to mass (m²/kg) for pieces over 10 cm, and the kick (m/s) that goes with it.
      const chi = Math.max(-2.2, Math.min(0.5, -0.95 + 0.45 * gauss(r)));
      const dv = Math.min(1500, 10 ** (0.9 * chi + 2.9 + 0.4 * gauss(r))) / 1000;
      const z = 2 * r() - 1,
        phi = 2 * Math.PI * r(),
        s = Math.sqrt(1 - z * z);
      const v = start[j].v.map((x, q) => x + dv * [s * Math.cos(phi), s * Math.sin(phi), z][q]);
      const el = elements(start[j].r, v);
      const rt = rates(el.a, el.e, el.inc);
      const hp = el.a * (1 - el.e) - RE,
        ha = el.a * (1 + el.e) - RE;
      // Drag works mostly near perigee: a circular orbit a quarter of the way up stands in.
      const hd = hp + 0.25 * (ha - hp);
      out.a[k] = el.a;
      out.e[k] = el.e;
      out.inc[k] = el.inc;
      out.node[k] = el.node;
      out.w[k] = el.w;
      out.M[k] = el.M;
      out.dNode[k] = rt.node;
      out.dW[k] = rt.w;
      out.dM[k] = rt.M;
      out.am[k] = 10 ** chi;
      out.dv[k] = dv * 1000;
      out.hDrag[k] = hd;
      out.life[k] = hp <= FLOOR || el.e >= 0.95 ? 0 : lifetime(hd, 10 ** chi);
      out.parent[k] = j;
    }
  });
  out.speed = Math.hypot(...start[0].v.map((x, q) => x - start[1].v[q]));
  return out;
}

/* Where each piece is t seconds after the collision, in Earth radii (inertial frame), into
   out (Float32Array, 3 per piece). Pieces that have come down get NaN. Returns how many are up. */
export function positions(f: Fragments, t: number, out: Float32Array): number {
  let up = 0;
  for (let k = 0; k < f.n; k++) {
    if (t >= f.life[k]) {
      out[k * 3] = out[k * 3 + 1] = out[k * 3 + 2] = NaN;
      continue;
    }
    up++;
    // Drag lowers the orbit and rounds it off.
    let a = f.a[k],
      e = f.e[k];
    if (t > 0 && f.life[k] < 1e12) {
      const h = heightAfter(f.hDrag[k], f.am[k], t);
      a -= f.hDrag[k] - h;
      e *= Math.max(0, (h - FLOOR) / (f.hDrag[k] - FLOOR));
    }
    const node = f.node[k] + f.dNode[k] * t,
      w = f.w[k] + f.dW[k] * t;
    const M = (f.M[k] + f.dM[k] * t) % (2 * Math.PI);
    let E = M + e * Math.sin(M);
    for (let q = 0; q < 6; q++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e),
      yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(w),
      sw = Math.sin(w),
      cO = Math.cos(node),
      sO = Math.sin(node),
      ci = Math.cos(f.inc[k]),
      si = Math.sin(f.inc[k]);
    out[k * 3] = ((cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp) / RE;
    out[k * 3 + 1] = ((cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp) / RE;
    out[k * 3 + 2] = (sw * si * xp + cw * si * yp) / RE;
  }
  return up;
}

// How many pieces are still up after each of the times (s).
export const remaining = (f: Fragments, times: readonly number[]): number[] =>
  times.map((t) => {
    let up = 0;
    for (let k = 0; k < f.n; k++) if (f.life[k] > t) up++;
    return up;
  });

/* How far round the Earth the pieces of one parent have spread, measured on their nodes
   (where the orbits cross the equator going north): the shortest arc that holds nine in ten
   of them, so a few very fast pieces do not count. */
export function spread(f: Fragments, t: number, parent: number): number {
  const nodes: number[] = [];
  for (let k = 0; k < f.n; k++) {
    if (f.parent[k] !== parent || t >= f.life[k]) continue;
    const o = ((f.node[k] + f.dNode[k] * t) / DEG) % 360;
    nodes.push(o < 0 ? o + 360 : o);
  }
  const n = nodes.length,
    m = Math.ceil(0.9 * n);
  if (n < 10) return 0;
  nodes.sort((x, y) => x - y);
  let best = 360;
  for (let k = 0; k < n; k++) {
    const end = k + m - 1;
    best = Math.min(best, (end < n ? nodes[end] : nodes[end - n] + 360) - nodes[k]);
  }
  return best;
}
