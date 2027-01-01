/* ORBIT, theme: the distance ladder, the exercise «Build the ladder». Six rungs in a random
   order: put them so each one comes after the rung it stands on. The sums, with no page. */

import type { Bilingual } from "../shared/pages.ts";
import type { RungKey } from "./ladder.ts";

interface Piece {
  key: RungKey;
  /** What it needs from the rung below. */
  needs: Bilingual;
}

/** The ladder from the ground up: each piece stands on the one before it. */
export const PIECES: readonly Piece[] = [
  {
    key: "ancient",
    needs: [
      "Ingenting: bare skygger, en pinne og vinkler.",
      "Nothing: just shadows, a stick and angles.",
    ],
  },
  {
    key: "transit",
    needs: [
      "Jordas størrelse, for å vite hvor langt fra hverandre observatørene sto.",
      "The size of the Earth, to know how far apart the observers stood.",
    ],
  },
  {
    key: "parallax",
    needs: [
      "Avstanden til Sola (AU): den er grunnlinjen stjernene flytter seg mot.",
      "The distance to the Sun (the AU): it is the baseline the stars shift against.",
    ],
  },
  {
    key: "cepheids",
    needs: [
      "Parallakser til cefeider i nærheten, for å gi loven ekte lysstyrke.",
      "Parallaxes of nearby Cepheids, to give the law a true brightness.",
    ],
  },
  {
    key: "supernovae",
    needs: [
      "Cefeider i galakser der det har vært en supernova, for å kalibrere dem.",
      "Cepheids in galaxies that had a supernova, to calibrate them.",
    ],
  },
  {
    key: "redshift",
    needs: [
      "Supernovaer langt ute, for å finne Hubble-konstanten som gjør z om til avstand.",
      "Supernovae far out, to find the Hubble constant that turns z into a distance.",
    ],
  },
];

/** A shuffled order of the piece indices that is never already right. */
export function shuffled(random: () => number = Math.random): number[] {
  const order = PIECES.map((_, k) => k);
  do {
    for (let k = order.length - 1; k > 0; k--) {
      const j = Math.floor(random() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
  } while (order.every((v, k) => v === k));
  return order;
}

/** Which places hold the right piece, from the ground up. */
export const rightPlaces = (order: readonly number[]): boolean[] => order.map((v, k) => v === k);

/** Swap the piece at a place with its neighbour above (+1) or below (−1). */
export function moved(order: readonly number[], place: number, by: 1 | -1): number[] {
  const to = place + by;
  if (to < 0 || to >= order.length) return [...order];
  const next = [...order];
  [next[place], next[to]] = [next[to], next[place]];
  return next;
}
