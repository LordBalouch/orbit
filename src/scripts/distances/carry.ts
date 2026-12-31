/* ORBIT, theme: the distance ladder, measure it yourself. How an error low on the ladder is
   carried all the way up: parallaxes that are a little too large make every Cepheid a little
   nearer, so every supernova is a little nearer, and the expansion rate a little higher. The
   sums, with no page. */

import { H0_LADDER, H0_PLANCK } from "./ladder.ts";

/** How much longer every distance really is, if the parallaxes we measured are
    `parallaxError` too large (0.02: 2 %) and the Cepheids really shine `magnitudeError`
    magnitudes brighter than we think. */
export const distanceFactor = (parallaxError: number, magnitudeError: number): number =>
  (1 + parallaxError) * 10 ** (0.2 * magnitudeError);

/** The expansion rate from the ladder once that error is put right (km/s per Mpc). */
export const h0With = (factor: number): number => H0_LADDER[0] / factor;

/** How much longer every distance would have to be for the ladder to agree with Planck. */
export const factorForPlanck = (): number => H0_LADDER[0] / H0_PLANCK[0];

/** The steps the error is carried through, with a distance on each (light years). The Cepheid
    error only touches the steps that stand on the Cepheids. */
export const CARRIED: readonly { no: string; en: string; ly: number; onCepheids: boolean }[] = [
  {
    no: "Parallakse: en cefeide i Melkeveien",
    en: "Parallax: a Cepheid in the Milky Way",
    ly: 1000,
    onCepheids: false,
  },
  {
    no: "Cepheider: Vindmøllegalaksen (M101)",
    en: "Cepheids: the Pinwheel Galaxy (M101)",
    ly: 2.1e7,
    onCepheids: true,
  },
  {
    no: "Supernovaer: en galakse i Comahopen",
    en: "Supernovae: a galaxy in the Coma Cluster",
    ly: 3.3e8,
    onCepheids: true,
  },
];
