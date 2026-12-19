/* ORBIT levels 5 and 6: the expanding universe, shared by the pages and the data build. A flat
   universe with the Planck 2018 values (H0 = 67.66, 31.11 % matter, and radiation), so it is
   13.8 billion years old and the edge of what we can see is 46 billion light years away.

   Distances are comoving: where an object is now. Its light left when it was much closer, and
   has travelled for the lookback time. */

export const LIGHT_SPEED_KMS = 299792.458;
export const HUBBLE = 67.66; // km/s per Mpc
export const MATTER = 0.3111;
/** Photons and neutrinos (Omega_r h^2 = 4.18e-5): small today, but they rule the first 50 000
    years, and so the distance to the microwave background. */
export const RADIATION = 4.18e-5 / (HUBBLE / 100) ** 2;
export const DARK_ENERGY = 1 - MATTER - RADIATION;
export const MLY_PER_MPC = 3.261563777;
/** One megaparsec in metres. */
export const MPC_METRES = 3.085677581491367e22;
/** The redshift of the microwave background (Planck 2018). */
export const CMB_REDSHIFT = 1089.9;
const HUBBLE_GYR = 977.792221 / HUBBLE; // 1/H0
const HUBBLE_MPC = LIGHT_SPEED_KMS / HUBBLE; // c/H0

/* (z, comoving distance in Mpc, lookback time in Gyr) from today back to a = 1e-7, by the
   trapezoid rule in log(a), fine enough to be exact to a part in a hundred thousand. */
const STEPS = 20000;
const REDSHIFTS = new Float64Array(STEPS + 1);
const DISTANCES = new Float64Array(STEPS + 1);
const TIMES = new Float64Array(STEPS + 1);
{
  // H(a)/H0 times a², which stays finite all the way back to a = 0.
  const e = (a: number) => Math.sqrt(RADIATION + MATTER * a + DARK_ENERGY * a ** 4);
  const lo = Math.log(1e-7);
  let d = 0;
  let t = 0;
  let previous = 1;
  let fd = 1 / e(1);
  let ft = 1 / e(1);
  for (let k = 1; k <= STEPS; k++) {
    const a = Math.exp((lo * k) / STEPS);
    const gd = a / e(a);
    const gt = (a * a) / e(a);
    const h = Math.log(previous) - Math.log(a);
    d += 0.5 * (fd + gd) * h;
    t += 0.5 * (ft + gt) * h;
    REDSHIFTS[k] = 1 / a - 1;
    DISTANCES[k] = d * HUBBLE_MPC;
    TIMES[k] = t * HUBBLE_GYR;
    previous = a;
    fd = gd;
    ft = gt;
  }
}

/** The age of the universe, in Gyr. */
export const AGE = TIMES[STEPS];
/** The edge of the observable universe, in Mpc. */
export const HORIZON = DISTANCES[STEPS];

/** Linear interpolation in a column that grows with k. */
function lookup(column: Float64Array, value: number, out: Float64Array): number {
  if (value <= 0) return 0;
  if (value >= column[STEPS]) return out[STEPS];
  let lo = 0;
  let hi = STEPS;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (column[mid] < value) lo = mid;
    else hi = mid;
  }
  return out[lo] + ((out[hi] - out[lo]) * (value - column[lo])) / (column[hi] - column[lo]);
}

/** Where an object at redshift z is now, in Mpc. */
export const comoving = (z: number): number => lookup(REDSHIFTS, z, DISTANCES);
/** How long its light has travelled, in Gyr. */
export const lookback = (z: number): number => lookup(REDSHIFTS, z, TIMES);
export const redshiftAtLookback = (gyr: number): number => lookup(TIMES, gyr, REDSHIFTS);
/** How far light reaches in a time (Gyr), measured now (Mpc). */
export const comovingAtLookback = (gyr: number): number => lookup(TIMES, gyr, DISTANCES);
export const lookbackAtComoving = (mpc: number): number => lookup(DISTANCES, mpc, TIMES);
/** The distance to the microwave background now, in Mpc. */
export const CMB_DISTANCE = comoving(CMB_REDSHIFT);
