/* ORBIT levels 5 and 6: the expanding universe, the same as orbit/kosmos.py. A flat universe
   with the Planck 2018 values (H0 = 67.66, 31.11 % matter, and radiation), so it is 13.8 billion
   years old and the edge of what we can see is 46 billion light years away.

   Distances are comoving: where an object is now. Its light left when it was much closer, and
   has travelled for the lookback time. */

import { tr, EN, LOCALE } from "../shared/language.ts";

export const C_KMS = 299792.458;
export const H0 = 67.66;
export const OM = 0.3111;
export const OR = 4.18e-5 / (H0 / 100) ** 2;
export const OL = 1 - OM - OR;
export const MLY = 3.261563777; // million light years per Mpc
export const Z_CMB = 1089.9;
const HUBBLE_GYR = 977.792221 / H0;
const HUBBLE_MPC = C_KMS / H0;

// (z, comoving distance in Mpc, lookback time in Gyr) from today back to a = 1e-7, by the
// trapezoid rule in log(a), as in the build.
const N = 20000;
const Z = new Float64Array(N + 1), D = new Float64Array(N + 1), T = new Float64Array(N + 1);
{
  const e = (a) => Math.sqrt(OR + OM * a + OL * a ** 4);
  const lo = Math.log(1e-7);
  let d = 0, t = 0, prev = 1, fd = 1 / e(1), ft = 1 / e(1);
  for (let k = 1; k <= N; k++) {
    const a = Math.exp((lo * k) / N), gd = a / e(a), gt = (a * a) / e(a), h = Math.log(prev) - Math.log(a);
    d += 0.5 * (fd + gd) * h;
    t += 0.5 * (ft + gt) * h;
    Z[k] = 1 / a - 1;
    D[k] = d * HUBBLE_MPC;
    T[k] = t * HUBBLE_GYR;
    prev = a;
    fd = gd;
    ft = gt;
  }
}
export const AGE = T[N];
export const HORIZON = D[N];

// Linear interpolation in a column that grows with k.
function lookup(col, v, out) {
  if (v <= 0) return 0;
  if (v >= col[N]) return out[N];
  let lo = 0, hi = N;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (col[m] < v) lo = m;
    else hi = m;
  }
  return out[lo] + ((out[hi] - out[lo]) * (v - col[lo])) / (col[hi] - col[lo]);
}

export const comoving = (z) => lookup(Z, z, D); // Mpc
export const lookback = (z) => lookup(Z, z, T); // Gyr
export const zAtLookback = (t) => lookup(T, t, Z);
export const comovingAtLookback = (t) => lookup(T, t, D); // how far light reaches in t Gyr (Mpc, now)
export const lookbackAtComoving = (d) => lookup(D, d, T);
export const CMB = comoving(Z_CMB);

// Words for times and distances, in the visitor's language.
const nf = new Intl.NumberFormat(LOCALE);
const nf1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function gyrText(t) {
  if (t >= 1) return `${(t >= 10 ? nf1 : nf2).format(t)} ${tr("milliarder år", "billion years")}`;
  if (t >= 0.001) return `${nf.format(Math.round(t * 1000))} ${tr("millioner år", "million years")}`;
  return `${nf.format(Math.round(t * 1e6 / 1000) * 1000)} ${tr("år", "years")}`;
}
export function mpcText(d) {
  const mly = d * MLY;
  if (mly >= 1000) return `${(mly >= 10000 ? nf1 : nf2).format(mly / 1000)} ${tr("milliarder lysår", "billion light years")}`;
  if (mly >= 10) return `${nf.format(Math.round(mly))} ${tr("millioner lysår", "million light years")}`;
  return `${nf1.format(mly)} ${tr("millioner lysår", "million light years")}`;
}
// The universe's age when light left (Gyr), in words.
export const ageThen = (t) => gyrText(Math.max(0, AGE - t));

/* What was happening in the universe, and on Earth, so many Gyr ago. Cosmic times are
   approximate; the Earth's are from geology. */
export const HISTORY = EN ? [
  [AGE, "the universe began, in the Big Bang"],
  [AGE - 0.000372, "the background radiation was sent out, as the universe became transparent"],
  [AGE - 0.2, "the first stars lit up"],
  [AGE - 1, "light from the first galaxies had cleared the fog of hydrogen"],
  [10, "star formation in the universe was at its peak"],
  [4.6, "the Sun and Earth formed"],
  [3.7, "the first life on Earth lived"],
  [0.54, "animal life took off in the Cambrian explosion"],
  [0.066, "the dinosaurs died out"],
] : [
  [AGE, "universet begynte, i Big Bang"],
  [AGE - 0.000372, "bakgrunnsstrålingen ble sendt ut, da universet ble gjennomsiktig"],
  [AGE - 0.2, "de første stjernene tentes"],
  [AGE - 1, "lyset fra de første galaksene hadde ryddet tåka av hydrogen"],
  [10, "stjernedannelsen i universet var på sitt høyeste"],
  [4.6, "sola og jorda ble dannet"],
  [3.7, "det første livet på jorda levde"],
  [0.54, "dyrelivet tok fart i den kambriske eksplosjonen"],
  [0.066, "dinosaurene døde ut"],
];
export function historyAt(t) {
  let best = null, err = Infinity;
  for (const [when, what] of HISTORY) {
    const e = Math.abs(Math.log((when + 1e-4) / (t + 1e-4)));
    if (e < err) {
      err = e;
      best = [when, what];
    }
  }
  if (!best || t < 0.01) return null;
  const [when, what] = best;
  if (Math.abs(when - t) <= 0.1 * Math.max(when, t)) return `${tr("omtrent da", "about when")} ${what}`;
  return when > t ? `${gyrText(when - t)} ${tr("etter at", "after")} ${what}` : `${gyrText(t - when)} ${tr("før", "before")} ${what}`;
}
