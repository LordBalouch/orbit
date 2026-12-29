/* ORBIT, theme: the cosmic calendar. The ages of the Earth as bands across the calendar: the
   time before the Earth, the eons, the eras, and in the last days the periods and epochs we live
   in. The boundaries are from the International Chronostratigraphic Chart (ICS 2024); the
   colours lean on its colours, toned for the dark page. */

import { tr } from "../shared/language.ts";
import { AGE_OF_UNIVERSE } from "./timeline.ts";
import { momentOf } from "./sheets.ts";

interface Era {
  /** Years before now, where it begins. */
  from: number;
  name: string;
  color: string;
  text: string;
}

/** From the oldest: where each begins, and its name and a line about it. */
const ERAS: readonly (readonly [number, string, string, string, string, string])[] = [
  [
    AGE_OF_UNIVERSE,
    "Før jorda",
    "Before the Earth",
    "#7c6be0",
    "Stjerner og galakser, men ingen jord ennå.",
    "Stars and galaxies, but no Earth yet.",
  ],
  [
    4.567e9,
    "Hadeikum",
    "Hadean",
    "#b8336a",
    "Den unge jorda: glødende, bombardert, og etter hvert med hav.",
    "The young Earth: glowing, bombarded, and in time with oceans.",
  ],
  [
    4.031e9,
    "Arkeikum",
    "Archean",
    "#d8507f",
    "De første kontinentene, og liv som bare er mikrober.",
    "The first continents, and life that is only microbes.",
  ],
  [
    2.5e9,
    "Proterozoikum",
    "Proterozoic",
    "#e0745e",
    "Oksygen i lufta, celler med kjerne, og til slutt de første dyrene.",
    "Oxygen in the air, cells with a nucleus, and at last the first animals.",
  ],
  [
    538.8e6,
    "Paleozoikum",
    "Paleozoic",
    "#5fa56f",
    "Dyr og planter tar havet og landet: fisk, skog, insekter og krypdyr.",
    "Animals and plants take the sea and the land: fish, forests, insects and reptiles.",
  ],
  [
    251.902e6,
    "Mesozoikum",
    "Mesozoic",
    "#3aa3b3",
    "Dinosaurenes tid.",
    "The age of the dinosaurs.",
  ],
  [
    66e6,
    "Paleogen",
    "Paleogene",
    "#d19a2e",
    "Pattedyrene tar over etter dinosaurene.",
    "The mammals take over from the dinosaurs.",
  ],
  [
    23.03e6,
    "Neogen",
    "Neogene",
    "#e2c13c",
    "Gresslettene brer seg, og menneskeapene skilles fra hverandre.",
    "Grasslands spread, and the great apes part ways.",
  ],
  [
    2.58e6,
    "Pleistocen",
    "Pleistocene",
    "#8fb8de",
    "Istidene, og slekten vår.",
    "The ice ages, and our genus.",
  ],
  [
    11700,
    "Holocen",
    "Holocene",
    "#e9dca6",
    "Tida etter siste istid: jordbruk, byer og all skrevet historie.",
    "The time since the last ice age: farming, cities and all written history.",
  ],
  [
    0,
    "Framtida",
    "The future",
    "#f472b6",
    "Det som kommer. Jo lenger fram, jo mer usikkert.",
    "What is to come. The further ahead, the less certain.",
  ],
];

const ERA_LIST: readonly Era[] = ERAS.map(([from, no, en, color, textNo, textEn]) => ({
  from,
  name: tr(no, en),
  color,
  text: tr(textNo, textEn),
}));

/** The era at a calendar moment. */
export function eraAt(at: number): Era {
  let found = ERA_LIST[0];
  for (const era of ERA_LIST) if (momentOf(era.from) <= at + 1e-9) found = era;
  return found;
}

/** The eras across a stretch of the calendar, each with its share of it, from 0 to 1. */
export function erasIn(from: number, to: number): { era: Era; start: number; end: number }[] {
  const out: { era: Era; start: number; end: number }[] = [];
  ERA_LIST.forEach((era, i) => {
    const begins = momentOf(era.from);
    const next = ERA_LIST[i + 1];
    const ends = next ? momentOf(next.from) : Infinity;
    const a = Math.max(from, begins);
    const b = Math.min(to, ends);
    if (b > a) out.push({ era, start: (a - from) / (to - from), end: (b - from) / (to - from) });
  });
  return out;
}
