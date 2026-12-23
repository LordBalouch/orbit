/* ORBIT level 5: «Tomrommet». The Boötes Void, found in 1981 by Kirshner and others: a ball
   about 330 million light years across, some 700 million light years away, with about 60
   galaxies where an ordinary piece of space that size would have about 2,000. The picture puts
   the two side by side, one dot for every ten galaxies, and works out how bright the nearest
   big galaxy would look from the middle. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const ACROSS = 330; // million light years
const INSIDE = 60;
const ORDINARY = 2000;
const LY_PER_PC = 3.26156;
/** Absolute magnitude of a big galaxy like Andromeda. */
const BIG_GALAXY = -21.5;
/** The faintest you can see with the eye on a dark night. */
export const EYE = 6.5;

/** How bright a big galaxy looks from d million light years. */
export const magnitudeAt = (mly: number): number =>
  BIG_GALAXY + 5 * Math.log10((mly * 1e6) / LY_PER_PC / 10);

/** The distance to the nearest big galaxy from the middle: the edge, half way across. */
export const NEAREST = ACROSS / 2;

function dots(n: number, cx: number, seed: number): string {
  let s = seed;
  const r = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  return Array.from({ length: n }, () => {
    const a = r() * 2 * Math.PI;
    const d = 46 * Math.sqrt(r());
    return `<circle cx="${(cx + d * Math.cos(a)).toFixed(1)}" cy="${(58 + d * Math.sin(a)).toFixed(1)}" r="1.2" class="vd-dot"/>`;
  }).join("");
}

const picture =
  () => `<svg class="void-cmp" viewBox="0 0 280 124" role="img" aria-label="${tr("Vanlig rom og Boötes-tomrommet", "Ordinary space and the Boötes Void")}">
  <circle cx="70" cy="58" r="48" class="vd-ball"/>${dots(ORDINARY / 10, 70, 7)}
  <circle cx="210" cy="58" r="48" class="vd-ball"/>${dots(INSIDE / 10, 210, 11)}
  <text x="70" y="120" class="vd-label" text-anchor="middle">${tr("Vanlig rom", "Ordinary space")} · ${fmt.format(ORDINARY)}</text>
  <text x="210" y="120" class="vd-label" text-anchor="middle">Boötes · ${INSIDE}</text></svg>`;

/** The box. */
export function voidHtml(): string {
  const m = magnitudeAt(NEAREST);
  return `<div class="kicker spaced">${tr("Tomrommet", "The void")}</div>
    <p class="muted">${tr(
      `Mellom trådene i veven er det store tomrom. Det mest kjente er Boötes-tomrommet: ${fmt.format(ACROSS)} millioner lysår på tvers, med omtrent ${INSIDE} galakser der vanlig rom ville hatt ${fmt.format(ORDINARY)}. Én prikk er ti galakser.`,
      `Between the threads of the web lie great voids. The best known is the Boötes Void: ${fmt.format(ACROSS)} million light years across, with about ${INSIDE} galaxies where ordinary space would have ${fmt.format(ORDINARY)}. One dot is ten galaxies.`,
    )}</p>
    ${picture()}
    <p>${tr(
      `Hvis Melkeveien lå midt i, ville den nærmeste store galaksen vært rundt ${fmt.format(NEAREST)} millioner lysår unna, med størrelsesklasse ${fmt1.format(m)}. Øyet ser ned til ${fmt1.format(EYE)}. Natthimmelen ville bare hatt våre egne stjerner, og vi hadde ikke visst at andre galakser fantes før store teleskoper kom.`,
      `If the Milky Way lay in the middle, the nearest big galaxy would be about ${fmt.format(NEAREST)} million light years away, at magnitude ${fmt1.format(m)}. The eye sees down to ${fmt1.format(EYE)}. The night sky would hold only our own stars, and we would not have known other galaxies existed until big telescopes came.`,
    )}</p>
    <p class="note">${tr(
      "Kirshner mfl. 1981. Tallene er omtrentlige; tomrommet er ikke helt rundt, og noen av de 60 ligger i en tynn tråd gjennom det. Lysstyrken er regnet for en galakse som Andromeda.",
      "Kirshner et al. 1981. The numbers are rough; the void is not quite round, and some of the 60 lie in a thin thread through it. The brightness is worked out for a galaxy like Andromeda.",
    )}</p>`;
}
