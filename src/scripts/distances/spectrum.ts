/* ORBIT, theme: the distance ladder, the exercise «Measure the redshift». A spectrum with its
   lines where they really fall for three real objects, and the lines from the lab on a ruler you
   stretch by 1 + z until they match. The redshift then gives the distance. The sums, with no
   page: the spectra are drawn, not measured, with a smooth glow, the lines and a little noise. */

import { MLY_PER_MPC, comoving } from "../cosmos/cosmology.ts";
import type { Bilingual } from "../shared/pages.ts";

interface Line {
  nm: number;
  name: string;
}

interface SpectrumTarget {
  key: string;
  name: Bilingual;
  z: number;
  /** Dark lines (absorption, in the light of many stars) or bright ones (emission, from gas). */
  emission: boolean;
  lines: readonly Line[];
  note: Bilingual;
}

/** The lines old stars leave in a galaxy's light (nm, in the lab). */
const STARLIGHT: readonly Line[] = [
  { nm: 393.37, name: "Ca K" },
  { nm: 396.85, name: "Ca H" },
  { nm: 430.8, name: "G" },
  { nm: 517.3, name: "Mg" },
  { nm: 589.3, name: "Na" },
];
/** The lines glowing gas gives off round a quasar (nm, in the lab). */
const GLOWING_GAS: readonly Line[] = [
  { nm: 434.05, name: "Hγ" },
  { nm: 486.13, name: "Hβ" },
  { nm: 500.7, name: "[O III]" },
  { nm: 656.28, name: "Hα" },
];

export const SPECTRA: readonly SpectrumTarget[] = [
  {
    key: "m87",
    name: ["M87 i Virgohopen", "M87 in the Virgo Cluster"],
    z: 0.00428,
    emission: false,
    lines: STARLIGHT,
    note: [
      "Så nær at forskyvningen er under tre nanometer. Den egne farten i hopen er nesten like stor som utvidelsen, så avstanden blir litt for lang.",
      "So near that the shift is under three nanometres. Its own speed in the cluster is almost as large as the expansion, so the distance comes out a little long.",
    ],
  },
  {
    key: "ngc4889",
    name: ["NGC 4889 i Comahopen", "NGC 4889 in the Coma Cluster"],
    z: 0.0217,
    emission: false,
    lines: STARLIGHT,
    note: [
      "Den største galaksen i Comahopen. Her drukner den egne farten i utvidelsen.",
      "The largest galaxy in the Coma Cluster. Here its own speed drowns in the expansion.",
    ],
  },
  {
    key: "3c273",
    name: ["Kvasaren 3C 273", "The quasar 3C 273"],
    z: 0.158,
    emission: true,
    lines: GLOWING_GAS,
    note: [
      "Maarten Schmidt så i 1963 at de rare linjene var hydrogen strukket 16 %. Det som så ut som en stjerne, var noe ufattelig lyst milliarder av lysår unna: den første kvasaren.",
      "Maarten Schmidt saw in 1963 that the strange lines were hydrogen stretched 16 %. What looked like a star was something unimaginably bright billions of light years away: the first quasar.",
    ],
  },
];

/** The range of the plot (nm). */
export const FROM_NM = 380;
export const TO_NM = 780;
const WIDTH_NM = 1.4;

/** The spectrum as a list of brightnesses 0–1 from FROM_NM to TO_NM. */
export function spectrum(target: SpectrumTarget, points = 600): number[] {
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const out: number[] = [];
  for (let k = 0; k < points; k++) {
    const nm = FROM_NM + ((TO_NM - FROM_NM) * k) / (points - 1);
    const t = (nm - FROM_NM) / (TO_NM - FROM_NM);
    // old stars glow redder, a quasar bluer
    let v = target.emission ? 0.32 - 0.08 * t : 0.35 + 0.3 * t - 0.15 * t * t;
    for (const line of target.lines) {
      const at = line.nm * (1 + target.z);
      const g = Math.exp(-(((nm - at) / WIDTH_NM) ** 2) / 2);
      v += target.emission ? 0.55 * g : -0.28 * g;
    }
    out.push(Math.max(0, Math.min(1, v + (random() - 0.5) * 0.03)));
  }
  return out;
}

/** How far the lab lines stretched by 1 + z miss the real ones, on average (nm). */
export const missNm = (target: SpectrumTarget, z: number): number =>
  target.lines.reduce((sum, l) => sum + Math.abs(l.nm * (1 + z) - l.nm * (1 + target.z)), 0) /
  target.lines.length;

/** The distance now from a redshift, with the Planck model (light years). */
export const distanceFromZ = (z: number): number => comoving(z) * MLY_PER_MPC * 1e6;
