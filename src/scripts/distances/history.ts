/* ORBIT, theme: the distance ladder, the tab «History». How far off the measurements were when
   they were new, from Aristarchus to the radar, and the Great Debate of 1920, where you can
   take a side before the answer comes. */

import type { Bilingual } from "../shared/pages.ts";
import type { RungPicture } from "./pictures.ts";

interface Estimate {
  /** The year; negative is before Christ. */
  year: number;
  who: Bilingual;
  /** What they got, in the group's unit. */
  value: number;
  /** What we know today, in the same unit. */
  today: number;
  note: Bilingual;
}

interface Group {
  key: string;
  name: Bilingual;
  unit: Bilingual;
  estimates: readonly Estimate[];
}

const AU = 149_597_870.7;
const MOON_KM = 384_400;
const EARTH_KM = 6371;
/** The solar parallax is the angle the Earth's equatorial radius spans seen from the Sun. */
const EQUATOR_KM = 6378.14;
/** A parsec in light years. */
const PC_LY = 3.2616;
/** The expansion rate we compare with: between Planck (67) and the ladder (73). */
const H0_NOW = 70;

export const HISTORY: readonly Group[] = [
  {
    key: "au",
    name: ["Avstanden til sola", "The distance to the Sun"],
    unit: ["km", "km"],
    estimates: [
      {
        year: -270,
        who: ["Aristarkhos", "Aristarchus"],
        value: 19 * MOON_KM,
        today: AU,
        note: [
          "Halvmånen sa at sola var 19 ganger lenger unna enn månen. Den er 389 ganger.",
          "The half moon said the Sun was 19 times farther than the Moon. It is 389 times.",
        ],
      },
      {
        year: 150,
        who: ["Ptolemaios", "Ptolemy"],
        value: 1210 * EARTH_KM,
        today: AU,
        note: [
          "1210 jordradier. Tallet sto seg i nesten 1500 år.",
          "1,210 Earth radii. The number stood for almost 1,500 years.",
        ],
      },
      {
        year: 1672,
        who: ["Cassini og Richer", "Cassini and Richer"],
        value: 140e6,
        today: AU,
        note: [
          "Mars sett samtidig fra Paris og Cayenne. Første gang det kom nær.",
          "Mars seen at the same time from Paris and Cayenne. The first time it came close.",
        ],
      },
      {
        year: 1824,
        who: ["Encke", "Encke"],
        value: 153.3e6,
        today: AU,
        note: [
          "Venuspassasjene i 1761 og 1769, blant annet fra Vardø.",
          "The transits of Venus in 1761 and 1769, among other places from Vardø.",
        ],
      },
      {
        year: 1895,
        who: ["Newcomb", "Newcomb"],
        value: EQUATOR_KM / Math.tan((8.8 / 3600) * (Math.PI / 180)),
        today: AU,
        note: [
          "Solparallaksen 8,80″ fra alt som fantes. Vedtatt i Paris i 1896.",
          "The solar parallax 8.80″ from everything there was. Adopted in Paris in 1896.",
        ],
      },
      {
        year: 1961,
        who: ["Radar fra Venus", "Radar from Venus"],
        value: 149_598_500,
        today: AU,
        note: [
          "Et ekko fra Venus, timet i sekunder. Feilen var 500 km.",
          "An echo from Venus, timed in seconds. The error was 500 km.",
        ],
      },
    ],
  },
  {
    key: "stars",
    name: ["De første stjernene", "The first stars"],
    unit: ["lysår", "light years"],
    estimates: [
      {
        year: 1837,
        who: ["Struve: Vega", "Struve: Vega"],
        value: PC_LY / 0.125,
        today: 25.0,
        note: [
          "0,125″. Senere endret han til det dobbelte, som var verre.",
          "0.125″. He later changed it to twice that, which was worse.",
        ],
      },
      {
        year: 1838,
        who: ["Bessel: 61 Cygni", "Bessel: 61 Cygni"],
        value: PC_LY / 0.314,
        today: 11.4,
        note: [
          "0,314″. Den første parallaksen som ble godtatt.",
          "0.314″. The first parallax to be accepted.",
        ],
      },
      {
        year: 1839,
        who: ["Henderson: Alfa Centauri", "Henderson: Alpha Centauri"],
        value: PC_LY / 1.16,
        today: 4.37,
        note: [
          "1,16″, målt i Kapp ved Sørspissen av Afrika.",
          "1.16″, measured at the Cape at the southern tip of Africa.",
        ],
      },
    ],
  },
  {
    key: "milky-way",
    name: ["Hvor stor Melkeveien er", "How big the Milky Way is"],
    unit: ["lysår", "light years"],
    estimates: [
      {
        year: 1918,
        who: ["Shapley", "Shapley"],
        value: 300_000,
        today: 100_000,
        note: [
          "Kulehopene. Han hadde ikke regnet med støvet som demper lyset.",
          "The globular clusters. He had not counted on the dust that dims the light.",
        ],
      },
      {
        year: 1920,
        who: ["Curtis", "Curtis"],
        value: 30_000,
        today: 100_000,
        note: [
          "Stjernetellinger. Støvet skjulte det meste av skiva.",
          "Star counts. The dust hid most of the disc.",
        ],
      },
    ],
  },
  {
    key: "andromeda",
    name: ["Avstanden til Andromeda", "The distance to Andromeda"],
    unit: ["lysår", "light years"],
    estimates: [
      {
        year: 1917,
        who: ["Curtis", "Curtis"],
        value: 500_000,
        today: 2.5e6,
        note: [
          "Novaer i Andromeda, sammenlignet med novaer i Melkeveien.",
          "Novae in Andromeda, compared with novae in the Milky Way.",
        ],
      },
      {
        year: 1925,
        who: ["Hubble", "Hubble"],
        value: 900_000,
        today: 2.5e6,
        note: [
          "Cefeiden V1. Langt utenfor Melkeveien, men cefeidene var feilkalibrert.",
          "The Cepheid V1. Far outside the Milky Way, but the Cepheids were miscalibrated.",
        ],
      },
      {
        year: 1952,
        who: ["Baade", "Baade"],
        value: 1.8e6,
        today: 2.5e6,
        note: [
          "Det finnes to slags cefeider. Avstandene ble omtrent doblet.",
          "There are two kinds of Cepheids. The distances were roughly doubled.",
        ],
      },
    ],
  },
  {
    key: "h0",
    name: ["Hvor fort rommet utvider seg", "How fast space expands"],
    unit: ["km/s per Mpc", "km/s per Mpc"],
    estimates: [
      {
        year: 1929,
        who: ["Hubble", "Hubble"],
        value: 500,
        today: H0_NOW,
        note: [
          "Galaksene flyr fra oss. Men alle avstandene var for korte.",
          "The galaxies fly away from us. But all the distances were too short.",
        ],
      },
      {
        year: 1958,
        who: ["Sandage", "Sandage"],
        value: 75,
        today: H0_NOW,
        note: [
          "Det Hubble trodde var stjerner, var glødende gass. Tallet falt til 75.",
          "What Hubble took for stars was glowing gas. The number fell to 75.",
        ],
      },
      {
        year: 1976,
        who: ["Sandage og Tammann", "Sandage and Tammann"],
        value: 55,
        today: H0_NOW,
        note: [
          "I tjue år sto de mot de Vaucouleurs, som fikk 100.",
          "For twenty years they stood against de Vaucouleurs, who got 100.",
        ],
      },
      {
        year: 2001,
        who: ["Hubble-teleskopet", "The Hubble telescope"],
        value: 72,
        today: H0_NOW,
        note: [
          "Key Project: cefeider i 18 galakser. Striden var over, trodde man.",
          "The Key Project: Cepheids in 18 galaxies. The quarrel was over, people thought.",
        ],
      },
      {
        year: 2018,
        who: ["Planck", "Planck"],
        value: 67.4,
        today: H0_NOW,
        note: [
          "Fra bakgrunnsstrålingen. Stigen gir 73. Ingen vet ennå hvem som har rett.",
          "From the background radiation. The ladder gives 73. Nobody knows yet who is right.",
        ],
      },
    ],
  },
];

/** How many times too large (above 1) or too small (below 1) a measurement was. */
export const wrongBy = (e: Estimate): number => e.value / e.today;

type Side = "shapley" | "curtis";

interface Question {
  key: string;
  ask: Bilingual;
  shapley: Bilingual;
  curtis: Bilingual;
  /** Who was right; "neither" when both were off. */
  right: Side | "neither";
  answer: Bilingual;
}

/** The Great Debate in Washington, 26 April 1920: Harlow Shapley against Heber Curtis. */
export const DEBATE: readonly Question[] = [
  {
    key: "size",
    ask: ["Hvor stor er Melkeveien?", "How big is the Milky Way?"],
    shapley: ["300 000 lysår på tvers", "300,000 light years across"],
    curtis: ["30 000 lysår på tvers", "30,000 light years across"],
    right: "neither",
    answer: [
      "Begge bommet, omtrent like mye hver sin vei. Skiva er rundt 100 000 lysår. Ingen av dem visste om støvet som demper lyset fra fjerne stjerner.",
      "Both missed, about equally in opposite directions. The disc is about 100,000 light years. Neither knew about the dust that dims the light of distant stars.",
    ],
  },
  {
    key: "sun",
    ask: ["Hvor ligger sola i Melkeveien?", "Where is the Sun in the Milky Way?"],
    shapley: [
      "Langt ute, rundt 50 000 lysår fra midten",
      "Far out, about 50,000 light years from the centre",
    ],
    curtis: ["Nær midten", "Near the centre"],
    right: "shapley",
    answer: [
      "Shapley hadde rett. Kulehopene samler seg rundt et punkt i Skytten, og sola ligger 26 000 lysår derfra.",
      "Shapley was right. The globular clusters gather around a point in Sagittarius, and the Sun lies 26,000 light years from it.",
    ],
  },
  {
    key: "spirals",
    ask: ["Hva er spiraltåkene, som Andromeda?", "What are the spiral nebulae, like Andromeda?"],
    shapley: ["Skyer inne i Melkeveien", "Clouds inside the Milky Way"],
    curtis: ["Egne galakser langt borte", "Galaxies of their own, far away"],
    right: "curtis",
    answer: [
      "Curtis hadde rett. Natt til 6. oktober 1923 fant Edwin Hubble en cefeide i Andromeda på fotoplaten H335H. Han strøk over «N» for nova og skrev «VAR!». Avstanden kom langt utenfor Melkeveien.",
      "Curtis was right. On the night of 6 October 1923 Edwin Hubble found a Cepheid in Andromeda on the photographic plate H335H. He crossed out «N» for nova and wrote «VAR!». The distance came out far beyond the Milky Way.",
    ],
  },
];

/** Hubble's plate of V1 is not free to use, so the picture is Hubble's own look at the star. */
export const V1_PICTURE: RungPicture = {
  file: "distances/v1.jpg",
  caption: [
    "Cefeiden V1 i Andromeda, som Edwin Hubble fant i 1923, fotografert av Hubble-teleskopet fire ganger i 2010 og 2011. Den blir sterkere og svakere igjen hver 31,4. dag.",
    "The Cepheid V1 in Andromeda, which Edwin Hubble found in 1923, photographed by the Hubble telescope four times in 2010 and 2011. It brightens and fades again every 31.4 days.",
  ],
  credit: "NASA, ESA and the Hubble Heritage Team (STScI/AURA)",
  license: "CC BY 4.0",
  source: "https://esahubble.org/images/opo1115a/",
};
