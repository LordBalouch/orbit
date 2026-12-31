/* ORBIT, theme: the distance ladder, «Which distance?». In a growing universe one galaxy has
   four distances: where it is now (comoving), how far its light travelled, how far away it seems
   from how faint it is (luminosity distance), and from how large it looks (angular diameter
   distance). With Planck's values, as on levels 5 and 6. The sums, with no page. */

import { MLY_PER_MPC, comoving, lookback } from "../cosmos/cosmology.ts";

const ARCSEC_PER_RADIAN = 206264.8;

interface FourDistances {
  now: number;
  light: number;
  brightness: number;
  size: number;
}

/** The four distances to something at redshift z (light years). */
export function fourDistances(z: number): FourDistances {
  const now = comoving(z) * MLY_PER_MPC * 1e6;
  return {
    now,
    light: lookback(z) * 1e9,
    brightness: now * (1 + z),
    size: now / (1 + z),
  };
}

/** How large (arc seconds) something `sizeLy` across looks at redshift z. */
export const angleArcsec = (sizeLy: number, z: number): number =>
  (sizeLy / fourDistances(z).size) * ARCSEC_PER_RADIAN;

/** The redshift where things look smallest; beyond it they look larger again. */
export function smallestAt(): number {
  let best = 0.1;
  let bestSize = 0;
  for (let z = 0.1; z < 6; z += 0.005) {
    const size = fourDistances(z).size;
    if (size > bestSize) {
      bestSize = size;
      best = z;
    }
  }
  return best;
}
