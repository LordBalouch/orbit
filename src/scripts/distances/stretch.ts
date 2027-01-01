/* ORBIT, theme: the distance ladder, «The ant on the rubber band». Light from a far galaxy
   crawls towards us while the space it crawls through grows. Early on the space between grows
   faster than light can cross it, so the photon is carried further away before it starts to
   gain. The sums, with no page, from the Planck model in cosmos/cosmology.ts.

   The trick: a photon that reaches us today was, at each moment on the way, exactly as far from
   us (measured today) as a thing whose light left then. So at time t it is at comoving distance
   χ(z(t)), and its real distance then is that times the scale a = 1 / (1 + z). */

import { AGE, MLY_PER_MPC, comoving, lookback, redshiftAtLookback } from "../cosmos/cosmology.ts";
import type { Bilingual } from "../shared/pages.ts";

const GLY_PER_MPC = MLY_PER_MPC / 1000;

interface Source {
  key: string;
  name: Bilingual;
  z: number;
}

export const SOURCES: readonly Source[] = [
  { key: "3c273", name: ["Kvasaren 3C 273", "The quasar 3C 273"], z: 0.158 },
  { key: "z16", name: ["En galakse ved z = 1,6", "A galaxy at z = 1.6"], z: 1.6 },
  { key: "gnz11", name: ["GN-z11", "GN-z11"], z: 10.603 },
  { key: "cmb", name: ["Bakgrunnsstrålingen", "The background radiation"], z: 1089.9 },
];

interface Moment {
  /** Time since the Big Bang (billion years). */
  t: number;
  /** How far the photon and the galaxy are from us then (billion light years). */
  photon: number;
  galaxy: number;
}

/** The trip, from when the light left to today, in even steps of time. */
export function trip(z: number, steps = 240): Moment[] {
  const start = AGE - lookback(z);
  const far = comoving(z);
  const out: Moment[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = start + ((AGE - start) * k) / steps;
    const zt = k === 0 ? z : k === steps ? 0 : redshiftAtLookback(AGE - t);
    const a = 1 / (1 + zt);
    out.push({ t, photon: comoving(zt) * a * GLY_PER_MPC, galaxy: far * a * GLY_PER_MPC });
  }
  return out;
}

/** The furthest the photon gets from us, and when. */
export function turning(moments: readonly Moment[]): Moment {
  return moments.reduce((a, b) => (b.photon > a.photon ? b : a));
}
