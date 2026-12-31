/* ORBIT, theme: the distance ladder, measure it yourself. Radar to Venus, as in 1961: send a
   pulse when Venus is nearest, stop the clock when the echo comes back, and the time gives the
   distance to Venus (echoKm in ladder.ts), and from that the distance to the Sun. */

import { AU_KM } from "./ladder.ts";

/** Venus's orbit, in AU. At its nearest (inferior conjunction) it is 1 − 0.7233 AU from us. */
const VENUS_ORBIT_AU = 0.7233;
export const VENUS_NEAREST_KM = (1 - VENUS_ORBIT_AU) * AU_KM;

/** The distance to the Sun, from the distance to Venus at its nearest. */
export const auFromVenus = (km: number): number => km / (1 - VENUS_ORBIT_AU);

/** How much faster than real time the clock runs, so the wait is short. */
export const RADAR_SPEEDUP = 20;
