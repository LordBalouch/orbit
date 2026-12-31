/* ORBIT, theme: the distance ladder, the tab «How far?», part one: how long it takes to get to
   each landmark on the ladder on foot, by car, by plane, with the fastest probes and with light. */

import type { Bilingual } from "../shared/pages.ts";

const LIGHT_KMS = 299_792.458;
export const YEAR_S = 365.25 * 86_400;
/** The age of the universe, in years. */
export const UNIVERSE_YEARS = 13.8e9;

interface Vehicle {
  key: string;
  name: Bilingual;
  /** Speed in km/s. */
  kms: number;
  note: Bilingual;
}

export const VEHICLES: readonly Vehicle[] = [
  {
    key: "walk",
    name: ["Til fots", "On foot"],
    kms: 5 / 3600,
    note: ["5 km/t, uten pauser.", "5 km/h, without breaks."],
  },
  {
    key: "car",
    name: ["Bil", "Car"],
    kms: 100 / 3600,
    note: ["100 km/t, døgnet rundt.", "100 km/h, round the clock."],
  },
  {
    key: "jet",
    name: ["Fly", "Plane"],
    kms: 900 / 3600,
    note: ["Et passasjerfly, 900 km/t.", "An airliner, 900 km/h."],
  },
  {
    key: "voyager",
    name: ["Voyager 1", "Voyager 1"],
    kms: 17,
    note: [
      "17 km/s. Den har vært på vei siden 1977 og er det fjerneste vi har sendt.",
      "17 km/s. It has been on its way since 1977 and is the farthest thing we have sent.",
    ],
  },
  {
    key: "parker",
    name: ["Parker Solar Probe", "Parker Solar Probe"],
    kms: 192,
    note: [
      "192 km/s, det raskeste vi har laget, men bare når den stuper forbi sola.",
      "192 km/s, the fastest thing we have made, but only as it dives past the Sun.",
    ],
  },
  {
    key: "starshot",
    name: ["Lysseil", "Light sail"],
    kms: 0.2 * LIGHT_KMS,
    note: [
      "En femtedel av lysfarten. Breakthrough Starshot vil skyte små seil med laser. Bare en plan.",
      "A fifth of the speed of light. Breakthrough Starshot wants to push tiny sails with lasers. Only a plan.",
    ],
  },
  {
    key: "light",
    name: ["Lyset", "Light"],
    kms: LIGHT_KMS,
    note: ["300 000 km/s. Ingenting går fortere.", "300,000 km/s. Nothing goes faster."],
  },
];

/** How long the trip takes, in seconds, if nothing changes on the way. */
export const travelSeconds = (km: number, kms: number): number => km / kms;
