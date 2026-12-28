/* ORBIT, theme: sizes. Room and emptiness. How many of something round you know would fit inside
   a round thing (volume goes with the cube of the size), and how empty it is: ordinary matter
   is almost all space between the nuclei of its atoms, so without it a thing would shrink to a
   speck; and the big things are mostly space between stars and galaxies. */

import { tr } from "../shared/language.ts";
import { ratioText } from "./compare.ts";
import { MASS } from "./mass.ts";
import { sizeText, type Thing } from "./things.ts";

/** The density of an atomic nucleus, and of a neutron star, in kg/m³. */
const NUCLEUS_DENSITY = 2.3e17;

/** The round yardsticks: key, then plural, subject and object in Norwegian and English. */
const ROUND_STICKS: readonly (readonly [string, string, string, string, string, string, string])[] =
  [
    ["proton", "protoner", "protons", "Et proton", "A proton", "et proton", "a proton"],
    [
      "hydrogen",
      "hydrogenatomer",
      "hydrogen atoms",
      "Et hydrogenatom",
      "A hydrogen atom",
      "et hydrogenatom",
      "a hydrogen atom",
    ],
    ["earth", "jorder", "Earths", "Jorda", "The Earth", "Jorda", "the Earth"],
    ["sun", "soler", "Suns", "Sola", "The Sun", "sola", "the Sun"],
  ];

/** Things that are not round enough for volume to mean much: long, flat, or of no known size. */
const NOT_ROUND = new Set([
  "planck",
  "string",
  "electron",
  "quark",
  "dna",
  "hair",
  "bacterium",
  "red-blood-cell",
  "earth-orbit",
  "solar-system",
]);
const FLAT_KINDS = new Set(["human", "iss", "rocket", "earthly", "galaxy", "own"]);

const isRound = (thing: Thing) => !NOT_ROUND.has(thing.key) && !FLAT_KINDS.has(thing.kind);

/** How many of the nearest round yardstick fit inside, or how many of it fit in the yardstick. */
export function volumeText(thing: Thing, things: readonly Thing[]): string {
  if (!isRound(thing)) return "";
  let best: { row: (typeof ROUND_STICKS)[number]; size: number } | null = null;
  for (const row of ROUND_STICKS) {
    if (row[0] === thing.key) continue;
    const size = things.find((t) => t.key === row[0])?.size;
    if (!size) continue;
    if (!best || Math.abs(Math.log(thing.size / size)) < Math.abs(Math.log(thing.size / best.size)))
      best = { row, size };
  }
  if (!best) return "";
  const [, pluralNo, pluralEn, subjectNo, subjectEn, objectNo, objectEn] = best.row;
  const r = (thing.size / best.size) ** 3;
  if (r >= 1.5)
    return tr(
      `Volum: plass til ${ratioText(r)} ${pluralNo} inni.`,
      `Volume: room for ${ratioText(r)} ${pluralEn} inside.`,
    );
  if (r <= 1 / 1.5)
    return tr(
      `Volum: ${subjectNo} har plass til ${ratioText(1 / r)} av den.`,
      `Volume: ${subjectEn} has room for ${ratioText(1 / r)} of it.`,
    );
  return tr(`Volum: omtrent som ${objectNo}.`, `Volume: about that of ${objectEn}.`);
}

/** How big a mass would be with no space in its atoms, squeezed to the density of a nucleus. */
export const squeezedSize = (kg: number) => Math.cbrt((6 * kg) / (Math.PI * NUCLEUS_DENSITY));

/** Things with their own fact about emptiness, in Norwegian and English. */
const EMPTY: Readonly<Record<string, readonly [string, string]>> = {
  hydrogen: [
    "Nesten bare tomrom: var atomet en fotballbane, ville kjernen vært 1,7 mm, et sandkorn midt på.",
    "Almost all empty: if the atom were a football pitch, the nucleus would be 1.7 mm, a grain of sand in the middle.",
  ],
  person: [
    "Uten tomrommet i atomene ville alle de åtte milliardene menneskene fått plass i en sukkerbit.",
    "Without the space in their atoms, all eight billion people would fit in a sugar cube.",
  ],
  "neutron-star": [
    "Ikke noe tomrom: den er tett som en atomkjerne. En teskje av den veier rundt to milliarder tonn.",
    "No empty space: it is as dense as an atomic nucleus. A teaspoon of it weighs about two billion tonnes.",
  ],
  "earth-orbit": [
    "Var sola et sandkorn, ville Jorda vært et støvkorn fem centimeter unna.",
    "If the Sun were a grain of sand, the Earth would be a speck of dust five centimetres away.",
  ],
  "solar-system": [
    "Var sola et sandkorn, ville Neptun gått rundt den 1,6 meter unna, og alt imellom er nesten tomt.",
    "If the Sun were a grain of sand, Neptune would circle it 1.6 metres away, with almost nothing between.",
  ],
  "milky-way": [
    "Var sola et sandkorn, ville den nærmeste stjernen vært et nytt sandkorn 14 km unna.",
    "If the Sun were a grain of sand, the nearest star would be another grain 14 km away.",
  ],
  universe: [
    "I snitt er det rundt ett atom per fire kubikkmeter. Rommet mellom galaksene er tommere enn noe vakuum vi kan lage.",
    "On average there is about one atom per four cubic metres. The space between galaxies is emptier than any vacuum we can make.",
  ],
};

/** Ordinary matter: what the squeeze applies to. */
const SQUEEZABLE = new Set([
  "molecule",
  "life",
  "small",
  "rock",
  "human",
  "iss",
  "rocket",
  "earthly",
  "planet",
  "star",
]);

/** How empty it is, in a sentence, or empty when there is nothing to say. */
export function emptyText(thing: Thing): string {
  const own = EMPTY[thing.key];
  if (own) return tr(own[0], own[1]);
  const kg = MASS[thing.key];
  if (kg === undefined || !SQUEEZABLE.has(thing.kind) || thing.key === "sirius-b") return "";
  const size = sizeText(squeezedSize(kg));
  if (thing.kind === "star")
    return ["sun", "proxima"].includes(thing.key)
      ? tr(
          `Uten tomrommet i atomene ville den vært ${size} på tvers, som en nøytronstjerne. Men den er for lett til å ende slik: den blir en hvit dverg.`,
          `Without the space in its atoms it would be ${size} across, like a neutron star. But it is too light to end that way: it will become a white dwarf.`,
        )
      : tr(
          `Uten tomrommet i atomene ville den vært ${size} på tvers, som en nøytronstjerne. Slik kan den ende når den dør.`,
          `Without the space in its atoms it would be ${size} across, like a neutron star. That is how it may end when it dies.`,
        );
  return tr(
    `Uten tomrommet i atomene ville den vært ${size} på tvers.`,
    `Without the space in its atoms it would be ${size} across.`,
  );
}
