/* ORBIT, theme: the distance ladder, measure it yourself. The blink comparator: two pictures of
   the same patch of sky, half a year apart. One star is near, and hops by twice its parallax
   against the far ones. Find it, measure the hop, and get its distance. The sums, with no page. */

import type { Bilingual } from "../shared/pages.ts";
import { PARSEC_LY } from "./ladder.ts";

interface BlinkStar {
  name: Bilingual;
  /** Parallax (milliarcseconds): Gaia DR3, or Hipparcos for the brightest. */
  mas: number;
  /** Who measured it first, and when. */
  first: Bilingual;
}

/** In the order the game shows them: the history first, then the nearest. */
export const BLINK_STARS: readonly BlinkStar[] = [
  {
    name: ["61 Cygni", "61 Cygni"],
    mas: 285.99,
    first: [
      "Friedrich Bessel målte den i 1838: den første parallaksen.",
      "Friedrich Bessel measured it in 1838: the first parallax.",
    ],
  },
  {
    name: ["Vega", "Vega"],
    mas: 130.23,
    first: [
      "Friedrich Georg Wilhelm Struve målte den nesten samtidig, i 1837.",
      "Friedrich Georg Wilhelm Struve measured it at almost the same time, in 1837.",
    ],
  },
  {
    name: ["Alfa Centauri A", "Alpha Centauri A"],
    mas: 747.1,
    first: [
      "Thomas Henderson målte den fra Kapp det gode håp, og publiserte i 1839.",
      "Thomas Henderson measured it from the Cape of Good Hope, and published in 1839.",
    ],
  },
  {
    name: ["Barnards stjerne", "Barnard's Star"],
    mas: 546.98,
    first: [
      "Den flytter seg mest av alle stjerner på himmelen, over 10″ i året. Det er tatt bort her.",
      "It moves the most of any star across the sky, over 10″ a year. That is taken out here.",
    ],
  },
  {
    name: ["Proxima Centauri", "Proxima Centauri"],
    mas: 768.07,
    first: [
      "Den nærmeste stjernen. Robert Innes fant den i 1915.",
      "The nearest star. Robert Innes found it in 1915.",
    ],
  },
];

/** The hop between January and July: twice the parallax (arc seconds). */
export const hopArcsec = (star: BlinkStar): number => (2 * star.mas) / 1000;
/** The distance in light years from a measured hop. */
export const lightYearsFromHop = (hop: number): number => PARSEC_LY / (hop / 2);

export interface FieldStar {
  /** Where, as fractions of the picture. */
  u: number;
  v: number;
  /** Brightness, 0 to 1. */
  b: number;
}

/** The same far stars every time for a seed. */
export function farStars(seed: number, count = 70): FieldStar[] {
  let s = seed >>> 0 || 1;
  const random = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    u: 0.04 + random() * 0.92,
    v: 0.06 + random() * 0.88,
    b: random() ** 2,
  }));
}

/** Close enough: the measured hop within 4 % of the true one. */
export const closeEnough = (measured: number, truth: number): boolean =>
  Math.abs(measured - truth) / truth <= 0.04;
