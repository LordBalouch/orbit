/* ORBIT, theme: the distance ladder, «How small is an angle?» in the tab «The pedigree». The
   angles astronomers measure, from the Moon's width down to Gaia's best, each as a coin seen
   from far enough away. The sums, with no page. */

import type { Bilingual } from "../shared/pages.ts";
import { PARSEC_LY, coinKm } from "./ladder.ts";

interface Angle {
  arcsec: number;
  name: Bilingual;
}

export const ANGLES: readonly Angle[] = [
  { arcsec: 1800, name: ["Månen og Sola på himmelen", "The Moon and the Sun in the sky"] },
  {
    arcsec: 60,
    name: ["Det skarpeste øyet skiller to lys", "The sharpest eye tells two lights apart"],
  },
  {
    arcsec: 1,
    name: [
      "Det skarpeste lufta tillater fra bakken",
      "The sharpest the air allows from the ground",
    ],
  },
  {
    arcsec: 0.768,
    name: [
      "Parallaksen til Proxima Centauri, den største",
      "The parallax of Proxima Centauri, the largest",
    ],
  },
  { arcsec: 0.05, name: ["Hubble-teleskopets skarphet", "The sharpness of the Hubble telescope"] },
  {
    arcsec: 1e-3,
    name: ["Hipparcos' nøyaktighet (1989–1993)", "Hipparcos's accuracy (1989–1993)"],
  },
  {
    arcsec: 42e-6,
    name: ["Ringen rundt det svarte hullet i M87", "The ring round the black hole in M87"],
  },
  { arcsec: 1e-5, name: ["Gaias beste parallakser", "Gaia's best parallaxes"] },
];

/** How far away a star is whose parallax is this angle (light years). */
export const starLy = (arcsec: number): number => PARSEC_LY / arcsec;

/** How far away a 2 cm coin looks this small (km). */
export const coinAway = (arcsec: number): number => coinKm(arcsec);
