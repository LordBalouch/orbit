/* ORBIT level 6: «Slik fant vi ut av universet». A century of cosmology, one step at a time, from
   Slipher's redshifts in 1912 to DESI in 2024. The timeline looks like the ones on level 5 and
   for the black holes (cosmos/cluster-history.ts, black-holes/story.ts). */

import { tr } from "../shared/language.ts";

interface Milestone {
  year: number;
  no: string;
  en: string;
}

const STEPS: readonly Milestone[] = [
  {
    year: 1912,
    no: "Vesto Slipher måler fargen på lyset fra spiraltåker. Andromeda kommer mot oss, men nesten alle de andre fjerner seg, og fort.",
    en: "Vesto Slipher measures the colour of the light from spiral nebulae. Andromeda is coming towards us, but nearly all the others are moving away, and fast.",
  },
  {
    year: 1917,
    no: "Albert Einstein bruker den nye relativitetsteorien på hele universet. For å holde det i ro legger han til en kosmologisk konstant.",
    en: "Albert Einstein applies his new theory of relativity to the whole universe. To keep it still, he adds a cosmological constant.",
  },
  {
    year: 1922,
    no: "Alexander Friedmann viser at likningene like gjerne gir et univers som vokser eller krymper.",
    en: "Alexander Friedmann shows that the equations just as well give a universe that grows or shrinks.",
  },
  {
    year: 1927,
    no: "Georges Lemaître kobler det sammen: universet utvider seg, og galaksene fjerner seg desto fortere jo lenger unna de er.",
    en: "Georges Lemaître puts it together: the universe is expanding, and the galaxies move away the faster the further off they are.",
  },
  {
    year: 1929,
    no: "Edwin Hubble viser det med avstander til galaksene fra cefeidene. Einstein skal senere ha kalt konstanten sin den største tabben han gjorde.",
    en: "Edwin Hubble shows it with distances to the galaxies from the Cepheids. Einstein is said to have later called his constant his biggest blunder.",
  },
  {
    year: 1933,
    no: "Fritz Zwicky finner at galaksene i Comahopen farer så fort at hopen må holdes sammen av noe usynlig: mørk materie.",
    en: "Fritz Zwicky finds that the galaxies in the Coma Cluster race so fast that the cluster must be held together by something invisible: dark matter.",
  },
  {
    year: 1948,
    no: "Ralph Alpher og George Gamow regner ut at helium ble laget i et varmt tidlig univers. Alpher og Robert Herman spår at det må finnes en svak stråling igjen, rundt 5 grader.",
    en: "Ralph Alpher and George Gamow work out that helium was made in a hot early universe. Alpher and Robert Herman predict a faint leftover radiation, about 5 degrees.",
  },
  {
    year: 1949,
    no: "Fred Hoyle, som tror på et evig og uforanderlig univers, kaller den andre teorien «Big Bang» i et radioprogram på BBC. Navnet blir hengende.",
    en: "Fred Hoyle, who believes in an eternal, unchanging universe, calls the other theory «Big Bang» in a BBC radio talk. The name sticks.",
  },
  {
    year: 1965,
    no: "Arno Penzias og Robert Wilson finner bakgrunnsstrålingen, 3,5 grader, ved et uhell. Det evige universet taper.",
    en: "Arno Penzias and Robert Wilson find the background radiation, 3.5 degrees, by accident. The eternal universe loses.",
  },
  {
    year: 1970,
    no: "Vera Rubin og Kent Ford måler at stjernene ytterst i Andromeda går like fort som de innerst. Galaksene må også ha mørk materie.",
    en: "Vera Rubin and Kent Ford measure that the stars at the edge of Andromeda move as fast as those near the middle. Galaxies must have dark matter too.",
  },
  {
    year: 1980,
    no: "Alan Guth foreslår inflasjonen: et øyeblikk med voldsom vekst før det varme Big Bang, som forklarer hvorfor himmelen er så jevn.",
    en: "Alan Guth proposes inflation: a moment of violent growth before the hot Big Bang, which explains why the sky is so even.",
  },
  {
    year: 1992,
    no: "COBE har vist at bakgrunnsstrålingen er en perfekt svart kropp, og finner nå de små flekkene i den, 1 del av 100 000: frøene til galaksene.",
    en: "COBE has shown that the background radiation is a perfect black body, and now finds the small spots in it, 1 part in 100,000: the seeds of the galaxies.",
  },
  {
    year: 1998,
    no: "To lag finner med supernovaer at utvidelsen går fortere og fortere. Noe, kalt mørk energi, skyver.",
    en: "Two teams find with supernovae that the expansion is speeding up. Something, called dark energy, is pushing.",
  },
  {
    year: 2003,
    no: "WMAP kartlegger flekkene og gir alderen, 13,7 milliarder år, og oppskriften: 4 % vanlig stoff, 23 % mørk materie, 73 % mørk energi.",
    en: "WMAP maps the spots and gives the age, 13.7 billion years, and the recipe: 4 % ordinary matter, 23 % dark matter, 73 % dark energy.",
  },
  {
    year: 2005,
    no: "Lydbølgene fra det tidlige universet blir funnet i hvordan galaksene ligger, i Sloan- og 2dF-kartleggingene: standardlinjalen.",
    en: "The sound waves from the early universe are found in how the galaxies lie, in the Sloan and 2dF surveys: the standard ruler.",
  },
  {
    year: 2018,
    no: "Planck gir de endelige tallene: 13,8 milliarder år, 4,9 % vanlig stoff, 26 % mørk materie, 69 % mørk energi. Men Hubble-konstanten passer ikke med den fra cefeidene.",
    en: "Planck gives the final numbers: 13.8 billion years, 4.9 % ordinary matter, 26 % dark matter, 69 % dark energy. But the Hubble constant does not match the one from the Cepheids.",
  },
  {
    year: 2022,
    no: "James Webb begynner å se galakser fra de første 300 millioner årene, flere og lysere enn ventet.",
    en: "James Webb starts seeing galaxies from the first 300 million years, more and brighter than expected.",
  },
  {
    year: 2024,
    no: "DESI måler linjalen med millioner av galakser og finner tegn på at mørk energi kanskje svekkes med tiden. Det er ikke avgjort.",
    en: "DESI measures the ruler with millions of galaxies and finds hints that dark energy may weaken with time. It is not settled.",
  },
];

/** How many steps there are. */
export const UNIVERSE_STEPS = STEPS.length;

const START = STEPS[0].year;
const END = STEPS[STEPS.length - 1].year;
const xOf = (year: number) => 14 + ((year - START) / (END - START)) * 272;

function timeline(k: number): string {
  const dots = STEPS.map(
    (s, i) =>
      `<circle class="${i === k ? "hs-dot on" : i < k ? "hs-dot past" : "hs-dot"}" data-act="universe-story" data-k="${i}" cx="${xOf(s.year).toFixed(1)}" cy="${20 + (i % 2) * 10}" r="${i === k ? 7 : 5}"/>`,
  ).join("");
  return `<svg class="hs-line" viewBox="0 0 300 52" role="img" aria-label="${tr("Tidslinje", "Timeline")}">
    <line class="hs-axis" x1="14" x2="286" y1="25" y2="25"/>${dots}
    <text class="hs-label" x="14" y="50">${START}</text><text class="hs-label" x="${xOf(1965).toFixed(1)}" y="50" text-anchor="middle">1965</text><text class="hs-label" x="286" y="50" text-anchor="end">${END}</text>
  </svg>`;
}

/** The live part. */
export function universeStoryOut(k: number): string {
  const s = STEPS[k];
  return `${timeline(k)}<p><b>${s.year}</b> · ${tr(s.no, s.en)}</p>`;
}

/** The box. */
export function universeStoryHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Slik fant vi ut av universet", "How we worked out the universe")}</div>
    <div data-universe-story-out>${universeStoryOut(k)}</div>
    <div class="row">
      <button type="button" class="btn ghost" data-act="universe-story-step" data-step="-1" aria-label="${tr("Forrige", "Previous")}">◀</button>
      <button type="button" class="btn ghost" data-act="universe-story-step" data-step="1" aria-label="${tr("Neste", "Next")}">▶</button>
    </div>
    <p class="note">${tr("Trykk på prikkene eller pilene.", "Tap the dots or the arrows.")}</p>`;
}
