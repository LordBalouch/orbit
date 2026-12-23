/* ORBIT level 4: «Satellittproblemet». Computer models of dark matter (Klypin et al. and Moore et
   al., 1999) gave a galaxy like ours about 500 small dark haloes, each big enough to hold a
   dwarf galaxy. We knew of eleven. Then the sky surveys found ever fainter ones: SDSS from 2005,
   DES in 2015, and Pan-STARRS, HSC and DELVE since, to about 60 today. Many small haloes probably
   never got stars at all, because the first stars heated the gas so it could not cool and fall
   in. Corrected for what the surveys cannot yet see, the estimates are a few hundred that do
   have stars, so much of the problem has gone away. The Rubin Observatory, which started its
   survey in 2025, is expected to find many more. The counts here are rounded. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
type Two = [string, string];

/** Small dark haloes the models gave in 1999. */
export const PREDICTED = 500;
/** About how many of them have stars, by today's estimates (a few hundred). */
export const WITH_STARS = 220;
export const FROM_YEAR = 1930;
export const TO_YEAR = 2035;

/** Known satellites of the Milky Way after each step, roughly. */
const STEPS: [year: number, known: number, what: Two][] = [
  [
    1930,
    2,
    [
      "Bare de to magellanske skyene, kjent så lenge folk har sett på den sørlige himmelen.",
      "Only the two Magellanic Clouds, known for as long as people have looked at the southern sky.",
    ],
  ],
  [
    1937,
    4,
    [
      "Harlow Shapley finner Sculptor og Fornax på fotografiske plater: de første dverggalaksene.",
      "Harlow Shapley finds Sculptor and Fornax on photographic plates: the first dwarf galaxies.",
    ],
  ],
  [1950, 6, ["Leo I og Leo II på Palomar-platene.", "Leo I and Leo II on the Palomar plates."]],
  [1954, 8, ["Draco og Den lille bjørn.", "Draco and Ursa Minor."]],
  [1977, 9, ["Carina.", "Carina."]],
  [1990, 10, ["Sextans.", "Sextans."]],
  [
    1994,
    11,
    [
      "Skytten-dvergen, skjult bak sentrum av Melkeveien. Elleve kjente.",
      "The Sagittarius dwarf, hidden behind the centre of the Milky Way. Eleven known.",
    ],
  ],
  [
    1999,
    11,
    [
      "Datamodellene av mørk materie gir rundt 500 små haloer rundt en galakse som vår. Vi kjenner elleve. Hvor er resten?",
      "The computer models of dark matter give about 500 small haloes round a galaxy like ours. We know of eleven. Where are the rest?",
    ],
  ],
  [
    2005,
    13,
    [
      "Sloan Digital Sky Survey begynner å finne ultrasvake dverger, med bare noen hundre eller tusen stjerner.",
      "The Sloan Digital Sky Survey starts finding ultra-faint dwarfs, with only a few hundred or thousand stars.",
    ],
  ],
  [2010, 26, ["SDSS har funnet rundt femten.", "SDSS has found about fifteen."]],
  [
    2015,
    43,
    [
      "Dark Energy Survey i Chile finner sytten på ett år, på den sørlige himmelen.",
      "The Dark Energy Survey in Chile finds seventeen in one year, in the southern sky.",
    ],
  ],
  [
    2020,
    55,
    [
      "Pan-STARRS, Hyper Suprime-Cam og DELVE finner flere. Gaia måler hvordan de beveger seg.",
      "Pan-STARRS, Hyper Suprime-Cam and DELVE find more. Gaia measures how they move.",
    ],
  ],
  [
    2025,
    60,
    [
      "Rundt 60 kjente. Korrigert for det kartene ikke ser, er anslaget noen hundre med stjerner. Mange små haloer fikk trolig aldri stjerner, fordi de første stjernene varmet opp gassen.",
      "About 60 known. Corrected for what the maps cannot see, the estimate is a few hundred with stars. Many small haloes probably never got stars, because the first stars heated up the gas.",
    ],
  ],
  [
    2035,
    150,
    [
      "Spådd: Rubin-observatoriet, som startet i 2025, ventes å finne mange flere. Tallet her er bare et anslag.",
      "Forecast: the Rubin Observatory, which started in 2025, is expected to find many more. The number here is only a guess.",
    ],
  ],
];

/** The last step at or before a year. */
const stepAt = (year: number) => {
  let k = 0;
  for (let i = 0; i < STEPS.length; i++) if (STEPS[i][0] <= year) k = i;
  return STEPS[k];
};

/** Known satellites of the Milky Way in a year. */
export const satellitesKnown = (year: number): number => stepAt(year)[1];

function dotsSvg(known: number): string {
  const COLS = 25;
  const S = 12;
  let out = "";
  for (let i = 0; i < PREDICTED; i++) {
    const x = (i % COLS) * S + S / 2;
    const y = Math.floor(i / COLS) * S + S / 2;
    const cls = i < known ? "mis-found" : i < WITH_STARS ? "mis-stars" : "mis-dark";
    out += `<circle cx="${x}" cy="${y}" r="4" class="${cls}"/>`;
  }
  return `<svg class="mis-dots" viewBox="0 0 ${COLS * S} ${(PREDICTED / COLS) * S}" role="img" aria-label="${tr(`${known} av ${PREDICTED} funnet`, `${known} of ${PREDICTED} found`)}">${out}</svg>`;
}

/** The part that changes with the slider. */
export function missingOut(year: number): string {
  const [, known, what] = stepAt(year);
  return `${dotsSvg(known)}
    <div class="mis-key"><span><i class="mis-found"></i>${tr("funnet", "found")}</span><span><i class="mis-stars"></i>${tr("ventet med stjerner", "expected with stars")}</span><span><i class="mis-dark"></i>${tr("trolig helt mørke", "probably dark")}</span></div>
    <table class="travel"><tr><td>${tr("Året", "The year")}</td><td>${year}${year > 2025 ? tr(" (spådd)", " (forecast)") : ""}</td></tr>
    <tr><td>${tr("Kjente følgesvenner", "Known satellites")}</td><td>${tr(`rundt ${fmt.format(known)}`, `about ${fmt.format(known)}`)}</td></tr>
    <tr><td>${tr("Små haloer i modellene", "Small haloes in the models")}</td><td>${tr(`rundt ${PREDICTED}`, `about ${PREDICTED}`)}</td></tr></table>
    <p class="note">${tr(what[0], what[1])}</p>`;
}

/** The box. */
export function missingHtml(year: number): string {
  return `<div class="kicker spaced">${tr("Satellittproblemet", "The missing satellites")}</div>
    <p class="muted">${tr(
      "Mørk materie skulle gi Melkeveien hundrevis av små følgegalakser. I 1999 kjente vi elleve. Dra gjennom årene og se hvor mange vi har funnet siden.",
      "Dark matter should give the Milky Way hundreds of small companion galaxies. In 1999 we knew of eleven. Drag through the years and see how many we have found since.",
    )}</p>
    <label class="roche-slider"><span>${tr("Året", "The year")}</span><input type="range" min="${FROM_YEAR}" max="${TO_YEAR}" step="1" value="${year}" data-missing/></label>
    <div data-missing-out>${missingOut(year)}</div>`;
}
