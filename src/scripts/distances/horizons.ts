/* ORBIT, theme: the distance ladder, «The horizons» in the tab «How far?». Three limits round
   us, all measured now: the Hubble sphere, beyond which things move away faster than light; the
   event horizon, beyond which light we send today never arrives; and the edge of what we can
   see, where the background radiation comes from. The sums, with no page, from the Planck model
   in cosmos/cosmology.ts. */

import {
  CMB_REDSHIFT,
  DARK_ENERGY,
  HUBBLE,
  LIGHT_SPEED_KMS,
  MATTER,
  MLY_PER_MPC,
  RADIATION,
  comoving,
} from "../cosmos/cosmology.ts";
import type { Bilingual } from "../shared/pages.ts";

const GLY_PER_MPC = MLY_PER_MPC / 1000;
const HUBBLE_MPC = LIGHT_SPEED_KMS / HUBBLE;

/** Where things move away at the speed of light today (billion light years). */
export const HUBBLE_SPHERE = HUBBLE_MPC * GLY_PER_MPC;

/** One over E, the expansion rate at scale 1 / x in units of H0. */
const overE = (x: number) => 1 / Math.sqrt(RADIATION * x ** 4 + MATTER * x ** 3 + DARK_ENERGY);
/** How far light sent today ever gets, by the integral of c dt / a from now to forever. With
    x = 1 / a it runs over 0–1. */
export const EVENT_HORIZON = (() => {
  const steps = 4000;
  let sum = 0;
  for (let k = 0; k < steps; k++) sum += (overE(k / steps) + overE((k + 1) / steps)) / 2 / steps;
  return sum * HUBBLE_MPC * GLY_PER_MPC;
})();

/** The furthest we can see: where the background radiation comes from, now. */
export const SEEN = comoving(CMB_REDSHIFT) * GLY_PER_MPC;

interface Far {
  key: string;
  name: Bilingual;
  /** How far away it is now (billion light years). */
  gly: number;
}

const at = (z: number) => comoving(z) * GLY_PER_MPC;

export const FAR_THINGS: readonly Far[] = [
  { key: "andromeda", name: ["Andromeda", "Andromeda"], gly: 0.0025 },
  { key: "coma", name: ["Comahopen", "The Coma Cluster"], gly: 0.33 },
  { key: "3c273", name: ["Kvasaren 3C 273", "The quasar 3C 273"], gly: at(0.158) },
  { key: "z16", name: ["En galakse ved z = 1,6", "A galaxy at z = 1.6"], gly: at(1.6) },
  { key: "gnz11", name: ["GN-z11", "GN-z11"], gly: at(10.603) },
  { key: "cmb", name: ["Bakgrunnsstrålingen", "The background radiation"], gly: SEEN },
];

/** How fast it moves away from us now, in units of the speed of light. */
export const speedNow = (gly: number): number => gly / HUBBLE_SPHERE;
