/* ORBIT, theme: light. The spectrum from gamma rays to radio waves: what sends out each kind of
   light, which telescope sees it, how big one wave is, and how far down through the air it gets. */

import { tr } from "../shared/language.ts";

interface Band {
  key: string;
  name: string;
  /** Shortest and longest wavelength, in metres. */
  from: number;
  to: number;
  colour: string;
  sources: string;
  telescopes: string;
}

export const BANDS: readonly Band[] = [
  {
    key: "gamma",
    name: tr("Gammastråling", "Gamma rays"),
    from: 1e-14,
    to: 1e-11,
    colour: "#c084fc",
    sources: tr(
      "gammaglimt, pulsarer og strålene fra svarte hull",
      "gamma-ray bursts, pulsars and the jets from black holes",
    ),
    telescopes: tr("Fermi, i bane", "Fermi, in orbit"),
  },
  {
    key: "x",
    name: tr("Røntgen", "X-rays"),
    from: 1e-11,
    to: 1e-8,
    colour: "#818cf8",
    sources: tr(
      "gass på millioner av grader: rundt svarte hull, i galaksehoper og i solas korona",
      "gas at millions of degrees: around black holes, in galaxy clusters and in the Sun's corona",
    ),
    telescopes: tr("Chandra og XMM-Newton, i bane", "Chandra and XMM-Newton, in orbit"),
  },
  {
    key: "uv",
    name: tr("Ultrafiolett", "Ultraviolet"),
    from: 1e-8,
    to: 3.8e-7,
    colour: "#a78bfa",
    sources: tr(
      "varme, unge stjerner og den øvre atmosfæren på sola",
      "hot young stars and the Sun's upper atmosphere",
    ),
    telescopes: tr("Hubble, i bane", "Hubble, in orbit"),
  },
  {
    key: "visible",
    name: tr("Synlig lys", "Visible light"),
    from: 3.8e-7,
    to: 7.5e-7,
    colour: "#fde047",
    sources: tr("stjerner som sola", "stars like the Sun"),
    telescopes: tr(
      "øynene dine, VLT i Chile og Det nordiske optiske teleskopet på La Palma",
      "your eyes, the VLT in Chile and the Nordic Optical Telescope on La Palma",
    ),
  },
  {
    key: "ir",
    name: tr("Infrarødt", "Infrared"),
    from: 7.5e-7,
    to: 3e-4,
    colour: "#f87171",
    sources: tr(
      "kjølige stjerner, støv, planeter og deg (du lyser mest ved 9 µm)",
      "cool stars, dust, planets and you (you glow most at 9 µm)",
    ),
    telescopes: tr(
      "James Webb, i bane; noen smale vinduer fra fjelltopper",
      "James Webb, in orbit; a few narrow windows from mountain tops",
    ),
  },
  {
    key: "micro",
    name: tr("Mikrobølger", "Microwaves"),
    from: 3e-4,
    to: 0.3,
    colour: "#fb923c",
    sources: tr(
      "bakgrunnsstrålingen fra Big Bang (sterkest ved 1,06 mm) og kaldt støv",
      "the background radiation from the Big Bang (brightest at 1.06 mm) and cold dust",
    ),
    telescopes: tr(
      "Planck, i bane, og ALMA, 5 000 m oppe i Atacama",
      "Planck, in orbit, and ALMA, 5,000 m up in the Atacama",
    ),
  },
  {
    key: "radio",
    name: tr("Radio", "Radio"),
    from: 0.3,
    to: 100,
    colour: "#34d399",
    sources: tr(
      "hydrogen (linja på 21 cm), pulsarer, kvasarer og Jupiter",
      "hydrogen (the 21 cm line), pulsars, quasars and Jupiter",
    ),
    telescopes: tr("LOFAR, MeerKAT og FAST, på bakken", "LOFAR, MeerKAT and FAST, on the ground"),
  },
];

/** The band a wavelength (m) belongs to. */
export const bandAt = (metres: number): Band =>
  BANDS.find((b) => metres < b.to) ?? BANDS[BANDS.length - 1];

/**
 * How high up (km) half of the light at this wavelength has been taken by the air; 0 means it
 * reaches the ground. Simplified after NASA's well-known figure: the windows in the infrared are
 * real but drawn coarsely.
 */
const AIR: readonly (readonly [to: number, km: number])[] = [
  [1e-11, 30],
  [1e-8, 60],
  [2e-7, 100],
  [3.1e-7, 35],
  [9.5e-7, 0],
  [1.1e-6, 2],
  [1.4e-6, 0],
  [1.5e-6, 3],
  [1.8e-6, 0],
  [2e-6, 3],
  [2.4e-6, 0],
  [3e-6, 5],
  [4.2e-6, 0],
  [4.5e-6, 6],
  [5.2e-6, 0],
  [8e-6, 6],
  [1.3e-5, 0],
  [2.5e-5, 6],
  [3.5e-4, 14],
  [1e-3, 4],
  [15, 0],
  [Infinity, 200],
];

export const airHeightKm = (metres: number): number =>
  (AIR.find(([to]) => metres < to) ?? AIR[AIR.length - 1])[1];

/** The stretches of the axis with the same height, for drawing the air as steps. */
export const airSteps = (): readonly (readonly [from: number, to: number, km: number])[] =>
  AIR.map(([to, km], k) => [k ? AIR[k - 1][0] : 1e-14, Math.min(to, 100), km] as const);

const SIZES: readonly (readonly [metres: number, no: string, en: string])[] = [
  [1.7e-15, "et proton", "a proton"],
  [1.5e-14, "en atomkjerne", "an atomic nucleus"],
  [1e-10, "et atom", "an atom"],
  [1e-9, "et sukkermolekyl", "a sugar molecule"],
  [1e-7, "et virus", "a virus"],
  [2e-6, "en bakterie", "a bacterium"],
  [8e-6, "en rød blodcelle", "a red blood cell"],
  [8e-5, "tykkelsen på et hårstrå", "the width of a hair"],
  [1e-3, "et sandkorn", "a grain of sand"],
  [2.1e-2, "en tikroning", "a coin"],
  [0.2, "en hånd", "a hand"],
  [1.7, "et menneske", "a person"],
  [10, "et hus", "a house"],
  [100, "en fotballbane", "a football pitch"],
];

/** Something about as big as one wave. */
export function sizeLike(metres: number): string {
  let best = SIZES[0];
  for (const s of SIZES)
    if (Math.abs(Math.log10(s[0] / metres)) < Math.abs(Math.log10(best[0] / metres))) best = s;
  return tr(best[1], best[2]);
}
