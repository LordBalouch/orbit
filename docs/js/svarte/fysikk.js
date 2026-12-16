/* ORBIT, black holes: the physics, as plain functions (tested against Python and the literature).

   - The S stars move on Kepler orbits round Sagittarius A*.
   - Two black holes that spiral together lose energy to gravitational waves. Until they reach
     the innermost stable orbit, Newton's gravity with the energy loss from general relativity
     (the quadrupole formula) describes it well: the frequency rises as the time left to the
     merger to the power -3/8, the "chirp". After that the merged black hole rings down like a
     struck bell, at a frequency set by its mass and spin.
   - Light passing a black hole is bent: by 2 Rs / b radians at a distance b from it (Rs is the
     Schwarzschild radius). Closer than about 2.6 Rs it falls in: that is the shadow. */

export const G_KM = 1.4766250; // G M_sun / c^2, km
export const G_S = 4.9254909e-6; // G M_sun / c^3, seconds
export const RS_KM = 2 * G_KM; // Schwarzschild radius of one solar mass
export const SHADOW = Math.sqrt(27) / 2; // the shadow's radius in Schwarzschild radii
export const C_KMS = 299792.458;

// ---------- the S stars ----------
// Position (AU, galactic, relative to the black hole) of a star in a given year. s: a (AU), e,
// P (years), Tp (year of pericentre), P_ and Q_ (unit vectors to pericentre and 90 degrees on).
export function sStar(s, year, out = [0, 0, 0]) {
  let M = (2 * Math.PI * ((((year - s.Tp) / s.P) % 1) + 1)) % (2 * Math.PI);
  if (M > Math.PI) M -= 2 * Math.PI;
  let E = M + s.e * Math.sin(M);
  for (let k = 0; k < 30; k++) E -= (E - s.e * Math.sin(E) - M) / (1 - s.e * Math.cos(E));
  const x = s.a * (Math.cos(E) - s.e), y = s.a * Math.sqrt(1 - s.e * s.e) * Math.sin(E);
  for (let k = 0; k < 3; k++) out[k] = x * s.P_[k] + y * s.Q_[k];
  return out;
}
// Orbital speed (km/s) at r AU on an orbit of semi-major axis a AU round `mass` suns.
export const orbitSpeed = (mass, a, r) => 29.78469 * Math.sqrt(mass * (2 / r - 1 / a));
// The next pericentre after `year`.
export const nextPericentre = (s, year) => s.Tp + Math.ceil((year - s.Tp) / s.P) * s.P;

// ---------- two black holes spiralling together ----------
// Chirp mass (solar masses) of two masses.
export const chirpMass = (m1, m2) => Math.pow(m1 * m2, 0.6) / Math.pow(m1 + m2, 0.2);
// Seconds left to the merger when the gravitational waves have frequency f (Hz), chirp mass mc.
export const tauOf = (f, mc) => (5 / 256) * Math.pow(mc * G_S, -5 / 3) * Math.pow(Math.PI * f, -8 / 3);
// Wave frequency (Hz) tau seconds before the merger.
export const freqAt = (tau, mc) => Math.pow((5 / 256) / tau, 3 / 8) * Math.pow(mc * G_S, -5 / 8) / Math.PI;
// Wave frequency (Hz) at the innermost stable circular orbit, for a total mass m.
export const fIsco = (m) => 1 / (Math.pow(6, 1.5) * Math.PI * m * G_S);
// Separation (km) tau seconds before the merger.
export const separation = (tau, m1, m2) => Math.pow((256 / 5) * m1 * m2 * (m1 + m2) * (tau / G_S), 0.25) * G_KM;
// Separation (km) at which the wave frequency is f (Kepler: the orbit goes round at f / 2).
export const separationAt = (f, m) => Math.cbrt((1.32712440018e11 * m) / (Math.PI * f) ** 2);
// Ringdown of the merged black hole: frequency (Hz) and damping time (s), for mass mf and spin
// chi (Berti, Cardoso and Will 2006, the main mode).
export function ringdown(mf, chi = 0.69) {
  const w = 1.5251 - 1.1568 * Math.pow(1 - chi, 0.1292);
  const q = 0.7 + 1.4187 * Math.pow(1 - chi, -0.499);
  const f = w / (2 * Math.PI * mf * G_S);
  return { f, tau: q / (Math.PI * f) };
}

/* The sound: the wave as it reached the detectors (masses times 1 + z), shifted up by `shift`
   (1 = the real tone). Up to `maxSeconds` of the inspiral, then the ringdown of the new black
   hole; with `ring` false (neutron stars, which are torn apart before they merge) it just
   stops. Returns samples in -1..1 and where the merger is. */
export function chirpSound(m1, m2, mf, z, rate = 44100, shift = 1, maxSeconds = 4, ring = true) {
  const k = 1 + (z || 0);
  const M = (m1 + m2) * k, mc = chirpMass(m1, m2) * k;
  const fEnd = fIsco(M);
  const tau0 = Math.min(maxSeconds, tauOf(20, mc));
  const rd = ring ? ringdown((mf || 0.95 * (m1 + m2)) * k) : { f: fEnd, tau: 0.002 };
  const tRing = 6 * rd.tau;
  const n = Math.ceil((tau0 + tRing) * rate);
  const out = new Float32Array(n);
  let phase = 0, merge = n, amp = 0, f = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate, tau = tau0 - t;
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
  return { samples: out, merge: merge / rate, seconds: n / rate, fStart: freqAt(tau0, mc), fEnd, fRing: ring ? rd.f : null, capped: tau0 < tauOf(20, mc) };
}

// ---------- distance and time ----------
// Light travel time (million years) for redshift z, in a flat universe with H0 = 70 and 30 %
// matter (as on level 4).
export function lookbackMyr(z, H0 = 70, om = 0.3) {
  const n = 400, hubbleTime = (977.79222 / H0) * 1000;
  let t = 0;
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n) * z;
    t += 1 / ((1 + x) * Math.sqrt(om * (1 + x) ** 3 + 1 - om));
  }
  return (hubbleTime * t * z) / n;
}
// Energy radiated as gravitational waves: mass lost (suns) in joules, and in how many years the
// Sun would need to shine that much.
export function radiated(m1, m2, mf) {
  if (!mf) return null;
  const dm = m1 + m2 - mf, joules = dm * 1.98847e30 * 299792458 ** 2;
  return { dm, joules, sunYears: joules / (3.828e26 * 3.15576e7) };
}
