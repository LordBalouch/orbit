/* ORBIT, black holes: «Fra mørk stjerne til bilde». How black holes went from an idea to a
   picture, one step at a time, from Michell's dark stars in 1783 to the picture of Sagittarius A*
   in 2022. The timeline looks like the one on level 5 (cosmos/cluster-history.ts). */

import { tr } from "../shared/language.ts";

interface Milestone {
  year: number;
  no: string;
  en: string;
}

export const MILESTONES: readonly Milestone[] = [
  {
    year: 1783,
    no: "John Michell regner ut at en stjerne 500 ganger så stor som sola, like tett, ville holde på lyset sitt. Han kaller dem mørke stjerner og foreslår å finne dem ved stjerner som går i bane rundt dem.",
    en: "John Michell works out that a star 500 times as big as the Sun, just as dense, would hold on to its light. He calls them dark stars and suggests finding them by stars in orbit round them.",
  },
  {
    year: 1796,
    no: "Pierre-Simon Laplace kommer fram til det samme, men tar det ut av senere utgaver av boka si.",
    en: "Pierre-Simon Laplace arrives at the same idea, but takes it out of later editions of his book.",
  },
  {
    year: 1915,
    no: "Albert Einstein legger fram den generelle relativitetsteorien: tyngdekraft er krumt rom og tid.",
    en: "Albert Einstein presents general relativity: gravity is curved space and time.",
  },
  {
    year: 1916,
    no: "Karl Schwarzschild finner den første løsningen, mens han er soldat ved østfronten. Den har en grense der tida står stille sett utenfra: Schwarzschild-radien.",
    en: "Karl Schwarzschild finds the first solution, while a soldier on the Eastern Front. It has an edge where time stands still seen from outside: the Schwarzschild radius.",
  },
  {
    year: 1931,
    no: "Subrahmanyan Chandrasekhar viser at en hvit dverg ikke kan veie mer enn rundt 1,4 solmasser. Hva skjer med de tyngre?",
    en: "Subrahmanyan Chandrasekhar shows that a white dwarf cannot weigh more than about 1.4 solar masses. What happens to the heavier ones?",
  },
  {
    year: 1939,
    no: "Robert Oppenheimer og Hartland Snyder viser at en tung stjerne som faller sammen, stenger seg selv ute fra resten av universet.",
    en: "Robert Oppenheimer and Hartland Snyder show that a heavy star that collapses shuts itself off from the rest of the universe.",
  },
  {
    year: 1963,
    no: "Roy Kerr finner løsningen for et hull som spinner. Samme år viser Maarten Schmidt at kvasaren 3C 273 er milliarder av lysår unna, og så sterk at bare et svart hull kan drive den.",
    en: "Roy Kerr finds the solution for a spinning hole. The same year Maarten Schmidt shows that the quasar 3C 273 is billions of light years away, and so bright that only a black hole can power it.",
  },
  {
    year: 1965,
    no: "Roger Penrose viser at et svart hull med et punkt i midten der alt bryter sammen, ikke er et særtilfelle: det skjer når nok masse faller sammen.",
    en: "Roger Penrose shows that a black hole with a point in the middle where everything breaks down is no special case: it happens whenever enough mass collapses.",
  },
  {
    year: 1967,
    no: "John Wheeler gjør navnet «svart hull» kjent.",
    en: "John Wheeler makes the name «black hole» known.",
  },
  {
    year: 1972,
    no: "Cygnus X-1: en røntgenkilde i bane rundt en blå kjempe er for tung til å være en nøytronstjerne. Det første svarte hullet de fleste trodde på.",
    en: "Cygnus X-1: an X-ray source in orbit round a blue giant is too heavy to be a neutron star. The first black hole most people believed in.",
  },
  {
    year: 1974,
    no: "Stephen Hawking viser at svarte hull stråler svakt og til slutt fordamper.",
    en: "Stephen Hawking shows that black holes glow faintly and in the end evaporate.",
  },
  {
    year: 2002,
    no: "Etter ti år med målinger ser Reinhard Genzels og Andrea Ghez' grupper stjernen S2 gå en hel runde rundt Sagittarius A*. Det må være et svart hull på millioner av solmasser.",
    en: "After ten years of measurements, the groups of Reinhard Genzel and Andrea Ghez see the star S2 go a whole lap round Sagittarius A*. It must be a black hole of millions of solar masses.",
  },
  {
    year: 2015,
    no: "LIGO hører to svarte hull smelte sammen, 1,3 milliarder lysår unna: GW150914, de første gravitasjonsbølgene som er målt.",
    en: "LIGO hears two black holes merge, 1.3 billion light years away: GW150914, the first gravitational waves ever measured.",
  },
  {
    year: 2019,
    no: "Event Horizon Telescope viser det første bildet av et svart hull: ringen rundt M87*.",
    en: "The Event Horizon Telescope shows the first picture of a black hole: the ring round M87*.",
  },
  {
    year: 2020,
    no: "Nobelprisen i fysikk går til Penrose, Genzel og Ghez.",
    en: "The Nobel Prize in Physics goes to Penrose, Genzel and Ghez.",
  },
  {
    year: 2022,
    no: "Bildet av vårt eget svarte hull, Sagittarius A*.",
    en: "The picture of our own black hole, Sagittarius A*.",
  },
];

const START = MILESTONES[0].year;
const END = MILESTONES[MILESTONES.length - 1].year;
/** The years squeezed: the long quiet before 1900 takes a quarter of the line. */
const xOf = (year: number) =>
  year < 1900
    ? 14 + ((year - START) / (1900 - START)) * 68
    : 82 + ((year - 1900) / (END - 1900)) * 204;

function timeline(k: number): string {
  const dots = MILESTONES.map(
    (s, i) =>
      `<circle class="${i === k ? "hs-dot on" : i < k ? "hs-dot past" : "hs-dot"}" data-act="hole-story" data-k="${i}" cx="${xOf(s.year).toFixed(1)}" cy="${20 + (i % 2) * 10}" r="${i === k ? 7 : 5}"/>`,
  ).join("");
  return `<svg class="hs-line" viewBox="0 0 300 52" role="img" aria-label="${tr("Tidslinje", "Timeline")}">
    <line class="hs-axis" x1="14" x2="286" y1="25" y2="25"/>${dots}
    <text class="hs-label" x="14" y="50">${START}</text><text class="hs-label" x="82" y="50" text-anchor="middle">1900</text><text class="hs-label" x="286" y="50" text-anchor="end">${END}</text>
  </svg>`;
}

/** The live part. */
export function holeStoryOut(k: number): string {
  const s = MILESTONES[k];
  return `${timeline(k)}<p><b>${s.year}</b> · ${tr(s.no, s.en)}</p>`;
}

/** The box. */
export function holeStoryHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Fra mørk stjerne til bilde", "From dark star to picture")}</div>
    <div data-hole-story-out>${holeStoryOut(k)}</div>
    <div class="row">
      <button type="button" class="btn ghost" data-act="hole-story-step" data-step="-1" aria-label="${tr("Forrige", "Previous")}">◀</button>
      <button type="button" class="btn ghost" data-act="hole-story-step" data-step="1" aria-label="${tr("Neste", "Next")}">▶</button>
    </div>
    <p class="note">${tr("Trykk på prikkene eller pilene. Linja er presset sammen før 1900.", "Tap the dots or the arrows. The line is squeezed before 1900.")}</p>`;
}
