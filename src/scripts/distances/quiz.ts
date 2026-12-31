/* ORBIT, theme: the distance ladder, the tab «How far?», part three: guess the distance on a
   logarithmic slider. Being off by a factor of ten costs as much near as far. */

import type { Bilingual } from "../shared/pages.ts";
import { AU_KM, LIGHT_YEAR_KM } from "./ladder.ts";

interface Question {
  name: Bilingual;
  /** The true distance from us, in km. */
  km: number;
  fact: Bilingual;
}

export const QUESTIONS: readonly Question[] = [
  {
    name: ["Romstasjonen ISS", "The space station ISS"],
    km: 420,
    fact: [
      "Rett opp er den omtrent like langt unna som Trondheim er fra Oslo.",
      "Straight up it is about as far away as Trondheim is from Oslo.",
    ],
  },
  {
    name: ["Månen", "The Moon"],
    km: 384_400,
    fact: [
      "Alle planetene får plass mellom jorda og månen.",
      "All the planets fit between the Earth and the Moon.",
    ],
  },
  {
    name: ["Sola", "The Sun"],
    km: AU_KM,
    fact: ["Lyset bruker 8 minutter og 20 sekunder.", "The light takes 8 minutes and 20 seconds."],
  },
  {
    name: ["Neptun", "Neptune"],
    km: 30.07 * AU_KM,
    fact: [
      "Radiosignaler fra Voyager 2 brukte fire timer derfra.",
      "Radio signals from Voyager 2 took four hours from there.",
    ],
  },
  {
    name: ["Proxima Centauri, den nærmeste stjernen", "Proxima Centauri, the nearest star"],
    km: 4.25 * LIGHT_YEAR_KM,
    fact: [
      "Bessel målte den første stjerneavstanden i 1838.",
      "Bessel measured the first star distance in 1838.",
    ],
  },
  {
    name: ["Polarstjernen", "Polaris"],
    km: 433 * LIGHT_YEAR_KM,
    fact: [
      "Den er en cefeide, som stjernene på stigens trinn fem.",
      "It is a Cepheid, like the stars on rung five of the ladder.",
    ],
  },
  {
    name: ["Midten av Melkeveien", "The centre of the Milky Way"],
    km: 26_700 * LIGHT_YEAR_KM,
    fact: [
      "Der sitter et svart hull på fire millioner solmasser.",
      "A black hole of four million solar masses sits there.",
    ],
  },
  {
    name: ["Andromedagalaksen", "The Andromeda Galaxy"],
    km: 2.5e6 * LIGHT_YEAR_KM,
    fact: [
      "Blant det fjerneste du kan se med bare øynene.",
      "Among the farthest things you can see with your eyes alone.",
    ],
  },
  {
    name: ["Comahopen", "The Coma Cluster"],
    km: 3.3e8 * LIGHT_YEAR_KM,
    fact: [
      "Her fant Fritz Zwicky de første sporene av mørk materie i 1933.",
      "Here Fritz Zwicky found the first traces of dark matter in 1933.",
    ],
  },
  {
    name: ["Bakgrunnsstrålingen", "The background radiation"],
    km: 4.6e10 * LIGHT_YEAR_KM,
    fact: [
      "Lyset er 13,8 milliarder år gammelt, men stedet det kom fra er nå 46 milliarder lysår unna.",
      "The light is 13.8 billion years old, but the place it came from is now 46 billion light years away.",
    ],
  },
];

/** The slider runs from 10² to 10²⁴ km. */
export const LOG_KM_MIN = 2;
export const LOG_KM_MAX = 24;

/** Points for a guess: 100 when right, 25 less for each factor of ten off, never below 0. */
export const points = (guessKm: number, trueKm: number): number =>
  Math.max(0, Math.round(100 - 25 * Math.abs(Math.log10(guessKm / trueKm))));
