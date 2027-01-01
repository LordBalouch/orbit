/* ORBIT, theme: light. Each kind of atom gives off (or takes) light only at its own wavelengths:
   a bar code. The lines are the strongest in visible light, in air, from the NIST Atomic Spectra
   Database. The game: six real light sources, which atoms make their lines? */

import { tr } from "../shared/language.ts";

interface Element {
  key: string;
  symbol: string;
  name: string;
  /** The wavelengths of the lines, in nm. */
  lines: readonly number[];
}

export const ELEMENTS: readonly Element[] = [
  {
    key: "H",
    symbol: "H",
    name: tr("hydrogen", "hydrogen"),
    lines: [656.28, 486.13, 434.05, 410.17, 397.01],
  },
  {
    key: "He",
    symbol: "He",
    name: tr("helium", "helium"),
    lines: [706.52, 667.82, 587.56, 501.57, 492.19, 471.31, 447.15, 402.62],
  },
  { key: "Na", symbol: "Na", name: tr("natrium", "sodium"), lines: [589.0, 589.59, 568.82] },
  {
    key: "Ne",
    symbol: "Ne",
    name: tr("neon", "neon"),
    lines: [703.24, 692.95, 667.83, 659.9, 650.65, 640.22, 633.44, 614.31, 588.19, 585.25, 540.06],
  },
  {
    key: "Hg",
    symbol: "Hg",
    name: tr("kvikksølv", "mercury"),
    lines: [404.66, 435.83, 546.07, 576.96, 579.07],
  },
  { key: "O", symbol: "O", name: tr("oksygen", "oxygen"), lines: [557.73, 630.03, 636.38] },
  {
    key: "O2+",
    symbol: "O²⁺",
    name: tr("oksygen som har mistet to elektroner", "oxygen that has lost two electrons"),
    lines: [500.68, 495.89, 436.32],
  },
  {
    key: "N2+",
    symbol: "N₂⁺",
    name: tr(
      "nitrogen-molekyler som har mistet ett elektron",
      "nitrogen molecules missing one electron",
    ),
    lines: [391.44, 427.81],
  },
  { key: "Mg", symbol: "Mg", name: tr("magnesium", "magnesium"), lines: [516.73, 517.27, 518.36] },
  {
    key: "Ca+",
    symbol: "Ca⁺",
    name: tr("kalsium som har mistet ett elektron", "calcium missing one electron"),
    lines: [393.37, 396.85],
  },
  {
    key: "Fe",
    symbol: "Fe",
    name: tr("jern", "iron"),
    lines: [430.79, 438.35, 440.48, 495.76, 527.04],
  },
];

interface Source {
  key: string;
  name: string;
  /** Dark lines on a rainbow (light through cooler gas), or bright lines on black (hot gas). */
  dark: boolean;
  answer: readonly string[];
  /** What it says once you have got it right. */
  story: string;
}

export const SOURCES: readonly Source[] = [
  {
    key: "lamp",
    name: tr("Et gammelt gult gatelys", "An old yellow street lamp"),
    dark: false,
    answer: ["Na"],
    story: tr(
      "Natrium. Lavtrykkslampene lyser nesten bare med to linjer tett i tett ved 589 nm, derfor ser alt grått ut under dem.",
      "Sodium. The low-pressure lamps shine almost only in two lines close together at 589 nm, which is why everything looks grey under them.",
    ),
  },
  {
    key: "neon",
    name: tr("Et neonskilt", "A neon sign"),
    dark: false,
    answer: ["Ne"],
    story: tr(
      "Neon. Alle de røde og oransje linjene gir den varme fargen. Skilt i andre farger har som regel andre gasser.",
      "Neon. All the red and orange lines give the warm colour. Signs in other colours usually hold other gases.",
    ),
  },
  {
    key: "tube",
    name: tr("Et lysrør, uten det hvite pulveret", "A fluorescent tube, without its white powder"),
    dark: false,
    answer: ["Hg"],
    story: tr(
      "Kvikksølv. Det meste av lyset er ultrafiolett; pulveret på innsiden av glasset gjør det om til hvitt lys.",
      "Mercury. Most of its light is ultraviolet; the powder inside the glass turns it into white light.",
    ),
  },
  {
    key: "aurora",
    name: tr("Nordlyset", "The northern lights"),
    dark: false,
    answer: ["O", "N2+"],
    story: tr(
      "Oksygen gir det grønne (557,7 nm, 100–200 km oppe) og det røde høyest oppe; nitrogen gir det fiolette i nederkanten. Linjene fra oksygen er så «forbudt» at de bare lyser der lufta er tynn nok til at atomene ikke støter borti noe før de rekker å lyse.",
      "Oxygen gives the green (557.7 nm, 100–200 km up) and the red highest up; nitrogen gives the violet along the bottom edge. The oxygen lines are so “forbidden” that they only shine where the air is thin enough that the atoms bump into nothing before they have time to glow.",
    ),
  },
  {
    key: "orion",
    name: tr("Orion-tåken", "The Orion Nebula"),
    dark: false,
    answer: ["H", "He", "O2+"],
    story: tr(
      "Hydrogen, helium og oksygen som har mistet to elektroner. De grønne linjene ved 496 og 501 nm ble i 1864 tatt for et nytt stoff, «nebulium». Først i 1927 viste Ira Bowen at det var oksygen, i gass så tynn som ingen lab kan lage.",
      "Hydrogen, helium and oxygen that has lost two electrons. The green lines at 496 and 501 nm were taken in 1864 for a new element, “nebulium”. Only in 1927 did Ira Bowen show that it was oxygen, in gas thinner than any lab can make.",
    ),
  },
  {
    key: "sun",
    name: tr("Sola", "The Sun"),
    dark: true,
    answer: ["H", "Na", "Mg", "Ca+", "Fe"],
    story: tr(
      "Hydrogen, natrium, magnesium, kalsium og jern, blant mange flere. Fraunhofer tegnet 574 mørke linjer i 1814 uten å vite hva de var. Helium ble funnet i sola i 1868, 27 år før noen fant det på jorda, og har navnet fra solguden Helios.",
      "Hydrogen, sodium, magnesium, calcium and iron, among many more. Fraunhofer drew 574 dark lines in 1814 without knowing what they were. Helium was found in the Sun in 1868, 27 years before anyone found it on Earth, and is named after the sun god Helios.",
    ),
  },
];

/** How a guess compares with the answer: lines left unexplained, and atoms that are not there. */
export function check(
  chosen: ReadonlySet<string>,
  answer: readonly string[],
): { missing: number; extra: number; right: boolean } {
  const missing = answer.filter((k) => !chosen.has(k)).length;
  const extra = [...chosen].filter((k) => !answer.includes(k)).length;
  return { missing, extra, right: missing === 0 && extra === 0 };
}

/** The lines of a set of atoms, in nm. */
export const linesOf = (keys: Iterable<string>): number[] =>
  [...keys].flatMap((k) => ELEMENTS.find((e) => e.key === k)?.lines ?? []);
