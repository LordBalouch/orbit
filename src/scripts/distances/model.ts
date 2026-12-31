/* ORBIT, theme: the distance ladder, the tab «How far?», part two: the ladder as a model you
   could lay out where you live. Shrink the Sun to a football, a marble, a grain of sand or an
   atom, and see how far away everything else ends up, next to distances you know. */

import type { Bilingual } from "../shared/pages.ts";

const SUN_KM = 1_392_700;
export const EARTH_DIAMETER_KM = 12_742;

interface Size {
  key: string;
  name: Bilingual;
  /** The Sun's diameter in the model, in metres. */
  sunM: number;
}

export const SUN_SIZES: readonly Size[] = [
  { key: "football", name: ["en fotball (22 cm)", "a football (22 cm)"], sunM: 0.22 },
  { key: "marble", name: ["en klinkekule (1,5 cm)", "a marble (1.5 cm)"], sunM: 0.015 },
  { key: "sand", name: ["et sandkorn (0,5 mm)", "a grain of sand (0.5 mm)"], sunM: 5e-4 },
  { key: "atom", name: ["et atom (0,1 nm)", "an atom (0.1 nm)"], sunM: 1e-10 },
];

/** Distances everybody knows, in metres. */
export const EVERYDAY: readonly (readonly [number, Bilingual])[] = [
  [1.5e-14, ["en atomkjerne", "an atomic nucleus"]],
  [1e-10, ["et atom", "an atom"]],
  [1e-9, ["en nanometer", "a nanometre"]],
  [1e-6, ["en tusendels millimeter", "a thousandth of a millimetre"]],
  [1e-4, ["et hårstrå på tvers", "the width of a hair"]],
  [1e-3, ["en millimeter", "a millimetre"]],
  [0.01, ["en fingerbredd", "a finger's width"]],
  [0.3, ["en linjal", "a ruler"]],
  [1.8, ["et menneske", "a person"]],
  [20, ["et hus", "a house"]],
  [105, ["en fotballbane", "a football pitch"]],
  [1000, ["en kilometer", "a kilometre"]],
  [8849, ["Mount Everest i høyden", "Mount Everest's height"]],
  [42_195, ["et maraton", "a marathon"]],
  [305e3, ["Oslo–Bergen i luftlinje", "Oslo to Bergen as the crow flies"]],
  [1.75e6, ["Norge på langs", "the length of Norway"]],
  [5.9e6, ["Oslo–New York", "Oslo to New York"]],
  [1.2742e7, ["jordas diameter", "the Earth's diameter"]],
  [4.0075e7, ["jorda rundt", "once round the Earth"]],
  [3.844e8, ["avstanden til månen", "the distance to the Moon"]],
  [1.496e11, ["avstanden til sola", "the distance to the Sun"]],
  [9.461e15, ["et lysår", "a light year"]],
];

/** The model distance in metres for a real distance in km, with the Sun so many metres wide. */
export const modelMetres = (km: number, sunM: number): number => (km / SUN_KM) * sunM;

/** The everyday distance closest to a length (on a log scale), and how many of it. */
export function nearest(metres: number): { times: number; name: Bilingual } {
  let best = EVERYDAY[0];
  for (const e of EVERYDAY)
    if (Math.abs(Math.log(metres / e[0])) < Math.abs(Math.log(metres / best[0]))) best = e;
  return { times: metres / best[0], name: best[1] };
}
