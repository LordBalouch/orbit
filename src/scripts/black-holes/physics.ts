/* ORBIT, black holes: the physics, as plain functions (tested against the literature).

   - The S stars move on Kepler orbits round Sagittarius A*.
   - Two black holes that spiral together lose energy to gravitational waves. Until they reach
     the innermost stable orbit, Newton's gravity with the energy loss from general relativity
     (the quadrupole formula) describes it well: the frequency rises as the time left to the
     merger to the power -3/8, the "chirp". After that the merged black hole rings down like a
     struck bell, at a frequency set by its mass and spin.
   - Light passing a black hole is bent: by 2 Rs / b radians at a distance b from it (Rs is the
     Schwarzschild radius). Closer than about 2.6 Rs it falls in: that is the shadow. */

import type { SStar } from "./data.ts";

export const G_KM = 1.476625; // G M_sun / c^2, km
export const G_S = 4.9254909e-6; // G M_sun / c^3, seconds
export const RS_KM = 2 * G_KM; // Schwarzschild radius of one solar mass
export const SHADOW = Math.sqrt(27) / 2; // the shadow's radius in Schwarzschild radii
export const C_KMS = 299792.458;

type Orbit = Pick<SStar, "a" | "e" | "period" | "pericentreYear" | "axisP" | "axisQ">;

// ---------- the S stars ----------
/** Position (AU, galactic, relative to the black hole) of a star in a given year. */
export function sStar(s: Orbit, year: number, out: number[] = [0, 0, 0]): number[] {
  let M = (2 * Math.PI * ((((year - s.pericentreYear) / s.period) % 1) + 1)) % (2 * Math.PI);
  if (M > Math.PI) M -= 2 * Math.PI;
  let E = M + s.e * Math.sin(M);
  for (let k = 0; k < 30; k++) E -= (E - s.e * Math.sin(E) - M) / (1 - s.e * Math.cos(E));
  const x = s.a * (Math.cos(E) - s.e),
    y = s.a * Math.sqrt(1 - s.e * s.e) * Math.sin(E);
  for (let k = 0; k < 3; k++) out[k] = x * s.axisP[k] + y * s.axisQ[k];
  return out;
}
// Orbital speed (km/s) at r AU on an orbit of semi-major axis a AU round `mass` suns.
export const orbitSpeed = (mass: number, a: number, r: number): number =>
  29.78469 * Math.sqrt(mass * (2 / r - 1 / a));
// The next pericentre after `year`.
export const nextPericentre = (s: Orbit, year: number): number =>
  s.pericentreYear + Math.ceil((year - s.pericentreYear) / s.period) * s.period;

// ---------- two black holes spiralling together ----------
// Chirp mass (solar masses) of two masses.
export const chirpMass = (m1: number, m2: number): number =>
  Math.pow(m1 * m2, 0.6) / Math.pow(m1 + m2, 0.2);
// Seconds left to the merger when the gravitational waves have frequency f (Hz), chirp mass mc.
export const tauOf = (f: number, mc: number): number =>
  (5 / 256) * Math.pow(mc * G_S, -5 / 3) * Math.pow(Math.PI * f, -8 / 3);
// Wave frequency (Hz) tau seconds before the merger.
export const freqAt = (tau: number, mc: number): number =>
  (Math.pow(5 / 256 / tau, 3 / 8) * Math.pow(mc * G_S, -5 / 8)) / Math.PI;
// Wave frequency (Hz) at the innermost stable circular orbit, for a total mass m.
export const fIsco = (m: number): number => 1 / (Math.pow(6, 1.5) * Math.PI * m * G_S);
// Separation (km) tau seconds before the merger.
export const separation = (tau: number, m1: number, m2: number): number =>
  Math.pow((256 / 5) * m1 * m2 * (m1 + m2) * (tau / G_S), 0.25) * G_KM;
// Separation (km) at which the wave frequency is f (Kepler: the orbit goes round at f / 2).
export const separationAt = (f: number, m: number): number =>
  Math.cbrt((1.32712440018e11 * m) / (Math.PI * f) ** 2);
// Ringdown of the merged black hole: frequency (Hz) and damping time (s), for mass mf and spin
// chi (Berti, Cardoso and Will 2006, the main mode).
export function ringdown(mf: number, chi = 0.69): { f: number; tau: number } {
  const w = 1.5251 - 1.1568 * Math.pow(1 - chi, 0.1292);
  const q = 0.7 + 1.4187 * Math.pow(1 - chi, -0.499);
  const f = w / (2 * Math.PI * mf * G_S);
  return { f, tau: q / (Math.PI * f) };
}

/* The sound: the wave as it reached the detectors (masses times 1 + z), shifted up by `shift`
   (1 = the real tone). Up to `maxSeconds` of the inspiral, then the ringdown of the new black
   hole; with `ring` false (neutron stars, which are torn apart before they merge) it just
   stops. Returns samples in -1..1 and where the merger is. */
export function chirpSound(
  m1: number,
  m2: number,
  mf: number | null,
  z: number | null,
  rate = 44100,
  shift = 1,
  maxSeconds = 4,
  ring = true,
) {
  const k = 1 + (z || 0);
  const M = (m1 + m2) * k,
    mc = chirpMass(m1, m2) * k;
  const fEnd = fIsco(M);
  const tau0 = Math.min(maxSeconds, tauOf(20, mc));
  const rd = ring ? ringdown((mf || 0.95 * (m1 + m2)) * k) : { f: fEnd, tau: 0.002 };
  const tRing = 6 * rd.tau;
  const n = Math.ceil((tau0 + tRing) * rate);
  const out = new Float32Array(n);
  let phase = 0,
    merge = n,
    amp = 0,
    f = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate,
      tau = tau0 - t;
    if (tau > 0 && (f = freqAt(tau, mc)) < fEnd) {
      amp = Math.pow(f / fEnd, 2 / 3);
      merge = i;
    } else {
      // Ring down from where the inspiral stopped, with a short glide to the ringing tone.
      const s = (i - merge) / rate;
      f = fEnd + (rd.f - fEnd) * Math.min(1, s / (rd.tau * 0.8));
      amp = Math.exp(-s / rd.tau);
    }
    phase += (2 * Math.PI * f * shift) / rate;
    out[i] = amp * Math.sin(phase);
  }
  // Fade in over 60 ms so it does not click.
  for (let i = 0; i < Math.min(n, rate * 0.06); i++) out[i] *= i / (rate * 0.06);
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0; i < n; i++) out[i] *= 0.9 / (peak || 1);
  return {
    samples: out,
    merge: merge / rate,
    seconds: n / rate,
    fStart: freqAt(tau0, mc),
    fEnd,
    fRing: ring ? rd.f : null,
    capped: tau0 < tauOf(20, mc),
  };
}

// ---------- distance and time ----------
// Light travel time (million years) for redshift z, in a flat universe with H0 = 70 and 30 %
// matter (as on level 4).
export function lookbackMyr(z: number, H0 = 70, om = 0.3): number {
  const n = 400,
    hubbleTime = (977.79222 / H0) * 1000;
  let t = 0;
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n) * z;
    t += 1 / ((1 + x) * Math.sqrt(om * (1 + x) ** 3 + 1 - om));
  }
  return (hubbleTime * t * z) / n;
}
// Energy radiated as gravitational waves: mass lost (suns) in joules, and in how many years the
// Sun would need to shine that much.
export function radiated(
  m1: number,
  m2: number,
  mf: number | null,
): { dm: number; joules: number; sunYears: number } | null {
  if (!mf) return null;
  const dm = m1 + m2 - mf,
    joules = dm * 1.98847e30 * 299792458 ** 2;
  return { dm, joules, sunYears: joules / (3.828e26 * 3.15576e7) };
}

// ---------- light round a black hole, exactly ----------
/* Light paths round a Schwarzschild black hole, in units of its radius Rs. A ray in a plane
   through the hole obeys u'' + u = 3/2 u^2 (u = 1/r, ' = d/dphi), which is exact in general
   relativity. For a camera at r0 and a ray leaving it at the angle psi from the direction to the
   hole, this gives u along the ray for angles phi from the camera, and the angle at which the
   ray escapes (positive) or crosses the horizon (negative). Rays are spaced finely round the
   critical angle psiC, where they wind round the hole before they escape: t = 0.5 + 0.5 sign(d)
   ln(1 + |d| / EPS) / LN, d = psi - psiC, runs evenly over the rows. */
export const PATH_EPS = 1e-4;
export const PATH_LN = Math.log(1 + Math.PI / PATH_EPS);
export const pathT = (psi: number, psiC: number): number =>
  0.5 + (0.5 * Math.sign(psi - psiC) * Math.log(1 + Math.abs(psi - psiC) / PATH_EPS)) / PATH_LN;
function pathPsi(t: number, psiC: number): number {
  const s = (t - 0.5) * 2 * PATH_LN;
  return psiC + Math.sign(s) * PATH_EPS * (Math.exp(Math.abs(s)) - 1);
}
export function criticalAngle(r0: number): number {
  return Math.asin(Math.min(1, (SHADOW * Math.sqrt(1 - 1 / r0)) / r0));
}
/** The orbit equation for light: u'' = -u + 3/2 u^2. */
const f = (uu: number) => -uu + 1.5 * uu * uu;

// One ray: { end, u: Float32Array(nPhi) } with u sampled at phi = k / (nPhi - 1) * phiMax.
export function lightPath(
  r0: number,
  psi: number,
  nPhi = 160,
  phiMax = 3 * Math.PI,
): { end: number; u: Float32Array } {
  const b = (r0 * Math.sin(psi)) / Math.sqrt(1 - 1 / r0);
  let u = 1 / r0;
  let v = (psi < Math.PI / 2 ? 1 : -1) * Math.sqrt(Math.max(0, 1 / (b * b) - u * u * (1 - u)));
  const out = new Float32Array(nPhi);
  const dPhi = phiMax / (nPhi - 1);
  let phi = 0,
    k = 0,
    end = NaN;
  out[0] = u;
  k = 1;
  for (let step = 0; step < 20000; step++) {
    // Small steps where u changes fast (a ray close to radial).
    const h = Math.min(0.01, (0.02 * Math.max(u, 1e-9)) / Math.max(Math.abs(v), 1e-9));
    const k1u = v,
      k1v = f(u);
    const k2u = v + 0.5 * h * k1v,
      k2v = f(u + 0.5 * h * k1u);
    const k3u = v + 0.5 * h * k2v,
      k3v = f(u + 0.5 * h * k2u);
    const k4u = v + h * k3v,
      k4v = f(u + h * k3u);
    const u1 = u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u),
      v1 = v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    const phi1 = phi + h;
    while (k < nPhi && k * dPhi <= phi1) {
      const a = (k * dPhi - phi) / h;
      out[k++] = u + a * (u1 - u);
    }
    u = u1;
    v = v1;
    phi = phi1;
    if (u >= 1) {
      end = -phi;
      break;
    }
    // Far out and going away: the rest of the way is a straight line, phi grows by about u / |u'|.
    if (u < Math.min(2e-4, 1e-3 * Math.abs(v)) && v < 0) {
      end = phi + u / -v;
      break;
    }
  }
  if (Number.isNaN(end)) end = phi; // still winding round after 20 000 steps
  for (; k < nPhi; k++) out[k] = end < 0 ? 1 : 0;
  return { end, u: out };
}
// The whole table for a camera at r0: nPsi rows of nPhi u values, and where each ray ends.
export function lightPaths(r0: number, nPsi = 256, nPhi = 160, phiMax = 3 * Math.PI) {
  const psiC = criticalAngle(r0),
    t0 = pathT(0, psiC),
    t1 = pathT(Math.PI, psiC);
  const u = new Float32Array(nPsi * nPhi),
    end = new Float32Array(nPsi);
  for (let i = 0; i < nPsi; i++) {
    const psi = Math.min(Math.PI, Math.max(0, pathPsi(t0 + ((t1 - t0) * i) / (nPsi - 1), psiC)));
    const p = lightPath(r0, Math.max(psi, 1e-7), nPhi, phiMax);
    u.set(p.u, i * nPhi);
    end[i] = p.end;
  }
  return { psiC, t0, t1, u, end, nPsi, nPhi, phiMax };
}
