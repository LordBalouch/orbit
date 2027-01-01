/* ORBIT, theme: the distance ladder, the tab «The pedigree»: pick a thing in the sky and see
   which steps its distance stands on, from the ground up, and how the uncertainty grows with
   each. The errors are one standard deviation, relative, and add in quadrature. The sums, with
   no page. */

import { CMB_REDSHIFT, MLY_PER_MPC, comoving } from "../cosmos/cosmology.ts";
import type { Bilingual } from "../shared/pages.ts";
import { AU_KM, LIGHT_YEAR_KM, type RungKey } from "./ladder.ts";

/** A step is a rung of the ladder, or one of the routes beside it. */
type StepKey = RungKey | "radar" | "eclipse" | "trgb" | "maser" | "model";

/** The colour of the steps that are not rungs (the rungs keep their own). */
export const STEP_COLORS: Readonly<Record<Exclude<StepKey, RungKey>, string>> = {
  radar: "#67e8f9",
  eclipse: "#fcd34d",
  trgb: "#fca5a5",
  maser: "#5eead4",
  model: "#a5b4fc",
};

/** The names of the steps that are not rungs. */
export const STEP_NAMES: Readonly<Record<Exclude<StepKey, RungKey>, Bilingual>> = {
  radar: ["Radar og romsonder", "Radar and probes"],
  eclipse: ["Formørkelsesdobbeltstjerner", "Eclipsing binaries"],
  trgb: ["Toppen av de røde kjempene", "The tip of the red giant branch"],
  maser: ["Vannmaser", "Water maser"],
  model: ["Modellen av universet", "The model of the universe"],
};

interface Step {
  on: StepKey;
  /** What the step does for this object. */
  what: Bilingual;
  /** Its own relative error (one standard deviation). */
  error: number;
}

interface Target {
  key: string;
  name: Bilingual;
  ly: number;
  steps: readonly Step[];
  fact: Bilingual;
}

const AU_LY = AU_KM / LIGHT_YEAR_KM;
const MPC_LY = MLY_PER_MPC * 1e6;
/** The AU, from radar echoes off the planets and radio signals from probes: about 3 m. */
const RADAR: Step = {
  on: "radar",
  what: [
    "Radarekko fra planetene og radiosignaler fra romsonder gir avstanden til Sola (AU)",
    "Radar echoes off the planets and radio signals from probes give the distance to the Sun (the AU)",
  ],
  error: 2e-11,
};
const parallax = (error: number, what: Bilingual): Step => ({ on: "parallax", what, error });
/** Gaia's parallaxes of Cepheids in the Milky Way set their true brightness to about 1 %. */
const CEPHEID_ANCHOR = parallax(0.01, [
  "Gaia måler parallaksen til cefeider i Melkeveien og gir dem ekte lysstyrke",
  "Gaia measures the parallax of Cepheids in the Milky Way and gives them a true brightness",
]);

export const TARGETS: readonly Target[] = [
  {
    key: "moon",
    name: ["Månen", "The Moon"],
    ly: 384400 / LIGHT_YEAR_KM,
    steps: [
      {
        on: "laser",
        what: [
          "Laserpulser til speilene Apollo satte igjen, tiden fram og tilbake",
          "Laser pulses to the mirrors Apollo left, the time there and back",
        ],
        error: 1e-3 / 384400e3,
      },
    ],
    fact: [
      "Den best målte avstanden i rommet: rundt en millimeter. Slik vet vi at Månen flytter seg 3,8 cm lenger bort hvert år.",
      "The best measured distance in space: about a millimetre. That is how we know the Moon moves 3.8 cm further away each year.",
    ],
  },
  {
    key: "sun",
    name: ["Sola", "The Sun"],
    ly: AU_LY,
    steps: [RADAR],
    fact: [
      "Venuspassasjene ga AU til et par prosent. Radaren fra 1961 tok det ned til kilometer, og i 2012 ble AU definert som nøyaktig 149 597 870 700 m.",
      "The transits of Venus gave the AU to a few per cent. Radar from 1961 took it down to kilometres, and in 2012 the AU was defined as exactly 149,597,870,700 m.",
    ],
  },
  {
    key: "sirius",
    name: ["Sirius", "Sirius"],
    ly: 8.6,
    steps: [
      RADAR,
      parallax(0.0042, [
        "Hipparcos måler hvor mye Sirius flytter seg når Jorda går rundt Sola (379 tusendels buesekund)",
        "Hipparcos measures how much Sirius shifts as the Earth goes round the Sun (379 milliarcseconds)",
      ]),
    ],
    fact: [
      "Sirius er for sterk for Gaia, så den beste parallaksen er fortsatt fra Hipparcos på 1990-tallet.",
      "Sirius is too bright for Gaia, so the best parallax is still Hipparcos's from the 1990s.",
    ],
  },
  {
    key: "pleiades",
    name: ["Plejadene", "The Pleiades"],
    ly: 441,
    steps: [
      RADAR,
      parallax(0.003, [
        "Gaia måler parallaksen til over tusen stjerner i hopen og tar snittet",
        "Gaia measures the parallax of over a thousand stars in the cluster and takes the mean",
      ]),
    ],
    fact: [
      "Hipparcos sa 390 lysår, omtrent 10 % for nært, og striden varte i femten år. Radioteleskoper i 2014 og så Gaia ga de andre rett.",
      "Hipparcos said 390 light years, about 10 % too near, and the dispute lasted fifteen years. Radio telescopes in 2014 and then Gaia proved the others right.",
    ],
  },
  {
    key: "lmc",
    name: ["Den store magellanske sky", "The Large Magellanic Cloud"],
    ly: 49.59e3 * MLY_PER_MPC,
    steps: [
      RADAR,
      parallax(0.008, [
        "Parallakser og interferometri kalibrerer hvor lyse stjerner er per flate ut fra fargen",
        "Parallaxes and interferometry calibrate how bright stars are per area from their colour",
      ]),
      {
        on: "eclipse",
        what: [
          "20 par stjerner som formørker hverandre: tiden gir størrelsen, fargen lysstyrken per flate",
          "20 pairs of stars that eclipse each other: the timing gives the size, the colour the brightness per area",
        ],
        error: 0.0075,
      },
    ],
    fact: [
      "Avstanden er kjent til 1,1 %, og galaksen er et av de to ankrene cefeidene kalibreres mot.",
      "Its distance is known to 1.1 %, and the galaxy is one of the two anchors the Cepheids are calibrated against.",
    ],
  },
  {
    key: "andromeda",
    name: ["Andromeda", "Andromeda"],
    ly: 761e3 * MLY_PER_MPC,
    steps: [
      RADAR,
      CEPHEID_ANCHOR,
      {
        on: "cepheids",
        what: [
          "Hubble måler perioden og lysstyrken til 55 cefeider i Andromeda",
          "Hubble measures the period and brightness of 55 Cepheids in Andromeda",
        ],
        error: 0.018,
      },
    ],
    fact: [
      "Edwin Hubble fant den første cefeiden her i 1923 og sa 900 000 lysår. Han visste ikke at det finnes to slags cefeider.",
      "Edwin Hubble found the first Cepheid here in 1923 and said 900,000 light years. He did not know there are two kinds of Cepheid.",
    ],
  },
  {
    key: "ngc4258",
    name: ["NGC 4258", "NGC 4258"],
    ly: 7.576 * MPC_LY,
    steps: [
      {
        on: "maser",
        what: [
          "Vannmasere i skiva rundt det svarte hullet: farten langs synslinjen og hvor fort de flytter seg på himmelen gir avstanden med ren geometri",
          "Water masers in the disc round the black hole: their speed along the line of sight and how fast they move across the sky give the distance by pure geometry",
        ],
        error: 0.015,
      },
    ],
    fact: [
      "Hopper over hele stigen: ingen parallakse, ingen AU. Derfor er den det andre ankeret for cefeidene.",
      "Skips the whole ladder: no parallax, no AU. That is why it is the second anchor for the Cepheids.",
    ],
  },
  {
    key: "m87",
    name: ["M87", "M87"],
    ly: 16.8 * MPC_LY,
    steps: [
      RADAR,
      parallax(0.01, [
        "Parallakser gir lysstyrken til de klareste røde kjempene i Melkeveien",
        "Parallaxes give the brightness of the brightest red giants in the Milky Way",
      ]),
      {
        on: "trgb",
        what: [
          "Tuppen av rødkjempegrenen og hvor kornete galaksen ser ut (SBF)",
          "The tip of the red giant branch and how grainy the galaxy looks (SBF)",
        ],
        error: 0.047,
      },
    ],
    fact: [
      "Massen til det svarte hullet i bildet fra 2019 følger avstanden: 5 % lenger unna gir 5 % tyngre.",
      "The mass of the black hole in the 2019 picture follows the distance: 5 % further away makes it 5 % heavier.",
    ],
  },
  {
    key: "coma",
    name: ["Comahopen", "The Coma Cluster"],
    ly: 3.3e8,
    steps: [
      RADAR,
      CEPHEID_ANCHOR,
      {
        on: "cepheids",
        what: [
          "Cefeider i galakser der det har vært en type Ia-supernova kalibrerer supernovaene",
          "Cepheids in galaxies that had a type Ia supernova calibrate the supernovae",
        ],
        error: 0.013,
      },
      {
        on: "supernovae",
        what: [
          "Supernovaer i hopen, sammenlignet med de kalibrerte",
          "Supernovae in the cluster, compared with the calibrated ones",
        ],
        error: 0.04,
      },
    ],
    fact: [
      "Fritz Zwicky målte farten til galaksene her i 1933 og fant at hopen må være full av noe usynlig: mørk materie.",
      "Fritz Zwicky measured the speeds of the galaxies here in 1933 and found the cluster must be full of something unseen: dark matter.",
    ],
  },
  {
    key: "gnz11",
    name: ["GN-z11", "GN-z11"],
    ly: comoving(10.603) * MPC_LY,
    steps: [
      {
        on: "redshift",
        what: [
          "JWST finner linjene i spekteret strukket 11,6 ganger: z = 10,603",
          "JWST finds the lines in the spectrum stretched 11.6 times: z = 10.603",
        ],
        error: 1e-4,
      },
      {
        on: "model",
        what: [
          "Modellen av universet gjør z om til avstand, og den avhenger av H0: stigen og Planck er 8 % uenige",
          "The model of the universe turns z into a distance, and it depends on H0: the ladder and Planck disagree by 8 %",
        ],
        error: 0.04,
      },
    ],
    fact: [
      "Lyset dro for 13,4 milliarder år siden. Her er det modellen, ikke målingen, som er usikker.",
      "The light left 13.4 billion years ago. Here it is the model, not the measurement, that is uncertain.",
    ],
  },
  {
    key: "cmb",
    name: ["Bakgrunnsstrålingen", "The background radiation"],
    ly: comoving(CMB_REDSHIFT) * MPC_LY,
    steps: [
      {
        on: "ruler",
        what: [
          "Flekkene i bakgrunnsstrålingen har en kjent størrelse (lydbølgene i det unge universet)",
          "The spots in the background radiation have a known size (the sound waves in the young universe)",
        ],
        error: 0.003,
      },
      {
        on: "model",
        what: [
          "Modellen av universet, som Planck tilpasser til de samme flekkene",
          "The model of the universe, which Planck fits to the same spots",
        ],
        error: 0.007,
      },
    ],
    fact: [
      "Det fjerneste vi kan se. Lyset dro 380 000 år etter Big Bang fra stoff som nå er rundt 45 milliarder lysår unna.",
      "The furthest we can see. The light left 380,000 years after the Big Bang from matter that is now about 45 billion light years away.",
    ],
  },
];

/** The relative error after each step, the errors added in quadrature. */
export const carried = (steps: readonly Step[]): number[] => {
  let sum = 0;
  return steps.map((s) => {
    sum += s.error ** 2;
    return Math.sqrt(sum);
  });
};

/** The step that adds the most error. */
export const weakest = (steps: readonly Step[]): Step =>
  steps.reduce((a, b) => (b.error > a.error ? b : a));
