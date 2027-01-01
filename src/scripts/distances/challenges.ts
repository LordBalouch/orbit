/* ORBIT, theme: the distance ladder, «The challenge on each tab». One question at the foot of
   each tab, answered from what the tab shows, and a count of how many are done, kept in the
   browser. The questions and the sums, with no page. */

import type { Bilingual } from "../shared/pages.ts";

interface Challenge {
  key: string;
  question: Bilingual;
  options: readonly Bilingual[];
  right: number;
  why: Bilingual;
}

export const CHALLENGES: readonly Challenge[] = [
  {
    key: "measure",
    question: [
      "Hva målte Ole Rømer med Jupiter-månen Io?",
      "What did Ole Rømer measure with Jupiter's moon Io?",
    ],
    options: [
      ["Jupiters masse", "Jupiter's mass"],
      ["Lysfarten", "The speed of light"],
      ["Avstanden til Io", "The distance to Io"],
    ],
    right: 1,
    why: [
      "Formørkelsene kom for sent når Jorda var langt fra Jupiter: lyset trengte tid på den ekstra veien.",
      "The eclipses came late when the Earth was far from Jupiter: the light needed time for the extra distance.",
    ],
  },
  {
    key: "routes",
    question: ["Hvilken metode hopper over hele stigen?", "Which method skips the whole ladder?"],
    options: [
      ["Toppen av de røde kjempene", "The tip of the red giant branch"],
      ["Tully–Fisher", "Tully–Fisher"],
      ["Vannmaseren i NGC 4258", "The water maser in NGC 4258"],
    ],
    right: 2,
    why: [
      "Masernes fart og hvor fort de flytter seg på himmelen gir avstanden med ren geometri, uten parallakser og uten AU.",
      "The masers' speed and how fast they move across the sky give the distance by pure geometry, with no parallaxes and no AU.",
    ],
  },
  {
    key: "pedigree",
    question: [
      "Hvilken avstand i rommet er best målt?",
      "Which distance in space is best measured?",
    ],
    options: [
      ["Til Månen", "To the Moon"],
      ["Til Sirius", "To Sirius"],
      ["Til Andromeda", "To Andromeda"],
    ],
    right: 0,
    why: [
      "Laserpulser til speilene fra Apollo gir den til rundt en millimeter av 384 400 km.",
      "Laser pulses to the mirrors from Apollo give it to about a millimetre in 384,400 km.",
    ],
  },
  {
    key: "history",
    question: [
      "Hva skjedde med universets alder da Baade rettet opp cefeidene i 1952?",
      "What happened to the age of the universe when Baade put the Cepheids right in 1952?",
    ],
    options: [
      ["Den ble omtrent doblet", "It roughly doubled"],
      ["Den ble halvert", "It was halved"],
      ["Den ble ikke endret", "It did not change"],
    ],
    right: 0,
    why: [
      "Alle avstander utenfor Melkeveien ble doblet, Hubble-konstanten halvert og universet dobbelt så gammelt, endelig eldre enn Jorda.",
      "Every distance beyond the Milky Way doubled, the Hubble constant halved and the universe became twice as old, older than the Earth at last.",
    ],
  },
  {
    key: "far",
    question: [
      "Kan lys vi sender i dag, nå fram til GN-z11?",
      "Can light we send today reach GN-z11?",
    ],
    options: [
      ["Ja, om 13,4 milliarder år", "Yes, in 13.4 billion years"],
      ["Ja, om 32 milliarder år", "Yes, in 32 billion years"],
      ["Nei, aldri", "No, never"],
    ],
    right: 2,
    why: [
      "Den er utenfor hendelseshorisonten, rundt 16,6 milliarder lysår: rommet mellom oss vokser for fort.",
      "It is beyond the event horizon, about 16.6 billion light years: the space between us grows too fast.",
    ],
  },
];

/** The challenges solved, from what the browser kept (unknown keys and bad data are dropped). */
export function solvedFrom(saved: string | null): string[] {
  try {
    const list: unknown = JSON.parse(saved ?? "[]");
    if (!Array.isArray(list)) return [];
    return CHALLENGES.map((c) => c.key).filter((key) => list.includes(key));
  } catch {
    return [];
  }
}

/** The list with one more solved, in the same order as the challenges. */
export const withSolved = (solved: readonly string[], key: string): string[] =>
  CHALLENGES.map((c) => c.key).filter((k) => k === key || solved.includes(k));
