/* ORBIT, theme: the distance ladder, «How far can you see?» in the tab «How far?». Five ways
   to look, from the bare eye to JWST: how much light each gathers, how faint it reaches, and the
   furthest thing it shows, with the rung its distance stands on. The sums, with no page. */

import { MLY_PER_MPC, comoving } from "../cosmos/cosmology.ts";
import type { Bilingual } from "../shared/pages.ts";
import type { RungKey } from "./ladder.ts";

/** The pupil of a dark-adapted eye (mm). */
const EYE_MM = 7;

interface Instrument {
  key: string;
  name: Bilingual;
  /** The opening that gathers the light (mm). */
  mm: number;
  /** The faintest magnitude it reaches (with long exposures for the telescopes in space). */
  faintest: number;
  furthest: Bilingual;
  ly: number;
  by: RungKey;
  note: Bilingual;
}

const gly = (z: number) => comoving(z) * MLY_PER_MPC * 1e6;

export const INSTRUMENTS: readonly Instrument[] = [
  {
    key: "eye",
    name: ["Øynene", "Your eyes"],
    mm: EYE_MM,
    faintest: 6.5,
    furthest: ["Andromedagalaksen", "The Andromeda Galaxy"],
    ly: 2.5e6,
    by: "cepheids",
    note: [
      "En svak, avlang flekk på en mørk høsthimmel. Lyset dro lenge før det fantes mennesker som oss. Med svært skarpe øyne og svart himmel kan noen se Triangelgalaksen, litt lenger ute.",
      "A faint, oval smudge in a dark autumn sky. The light left long before there were people like us. With very sharp eyes and a black sky some can see the Triangulum Galaxy, a little further out.",
    ],
  },
  {
    key: "binoculars",
    name: ["En kikkert (10×50)", "Binoculars (10×50)"],
    mm: 50,
    faintest: 9.5,
    furthest: ["Bodes galakse (M81)", "Bode's Galaxy (M81)"],
    ly: 1.2e7,
    by: "cepheids",
    note: [
      "En liten, lys tåke i Store bjørn, sammen med naboen M82. Avstanden er målt med cefeider Hubble fant.",
      "A small, bright haze in the Great Bear, beside its neighbour M82. The distance is measured with Cepheids Hubble found.",
    ],
  },
  {
    key: "telescope",
    name: ["Et amatørteleskop (20 cm)", "An amateur telescope (20 cm)"],
    mm: 200,
    faintest: 14,
    furthest: ["Kvasaren 3C 273", "The quasar 3C 273"],
    ly: gly(0.158),
    by: "redshift",
    note: [
      "Ser ut som en helt vanlig stjerne i Jomfruen. Men lyset har vært underveis i over to milliarder år: den lyseste kvasaren på himmelen, og det fjerneste du kan se med et teleskop i hagen.",
      "Looks like a quite ordinary star in Virgo. But its light has been on the way for over two billion years: the brightest quasar in the sky, and the furthest thing you can see with a telescope in the garden.",
    ],
  },
  {
    key: "hubble",
    name: ["Hubble-teleskopet", "The Hubble telescope"],
    mm: 2400,
    faintest: 31,
    furthest: ["GN-z11", "GN-z11"],
    ly: gly(10.603),
    by: "redshift",
    note: [
      "Hubble fant den i 2016, langt ute i det infrarøde, et par prikker på et bilde som ble eksponert i flere dager. Lyset dro rundt 430 millioner år etter Big Bang.",
      "Hubble found it in 2016, far into the infrared, a couple of dots in a picture exposed for days. The light left some 430 million years after the Big Bang.",
    ],
  },
  {
    key: "jwst",
    name: ["James Webb-teleskopet", "The James Webb telescope"],
    mm: 6500,
    faintest: 32,
    furthest: ["JADES-GS-z14-0", "JADES-GS-z14-0"],
    ly: gly(14.18),
    by: "redshift",
    note: [
      "Rødforskyvning 14,2, bekreftet i 2024. Lyset dro under 300 millioner år etter Big Bang, og galaksen var allerede overraskende stor og lys.",
      "Redshift 14.2, confirmed in 2024. The light left less than 300 million years after the Big Bang, and the galaxy was already surprisingly large and bright.",
    ],
  },
];

/** How many times more light the opening gathers than the eye. */
export const lightGathered = (mm: number): number => (mm / EYE_MM) ** 2;

/** How many times fainter it reaches than the eye, from the magnitudes. */
export const fainterThanEye = (faintest: number): number => 10 ** (0.4 * (faintest - 6.5));
