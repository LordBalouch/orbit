/* ORBIT level 4: «Messiers liste». Charles Messier hunted comets from Paris, and kept a list of
   fuzzy things in the sky that were not comets, so he would not be fooled by them again. The
   first 45 came out in 1774, the list reached 103 by 1781, and others added 104–110 from 1921
   to 1966 from his notes. He did not know what any of them were. Today we know that 40 of the
   110 are galaxies, millions of light-years away. */

import { tr } from "../shared/language.ts";

type Kind = "galaxy" | "globular" | "open" | "nebula" | "planetary" | "remnant" | "other";

const KINDS: [Kind, string, string, string][] = [
  ["galaxy", "galakse", "galaxy", "#f472b6"],
  ["globular", "kulehop", "globular cluster", "#fbbf24"],
  ["open", "åpen stjernehop", "open cluster", "#7dd3fc"],
  ["nebula", "gasståke", "nebula", "#f87171"],
  ["planetary", "planetarisk tåke", "planetary nebula", "#4ade80"],
  ["remnant", "supernovarest", "supernova remnant", "#c084fc"],
  ["other", "annet", "other", "#94a3b8"],
];

const GALAXIES = new Set([
  31, 32, 33, 49, 51, 58, 59, 60, 61, 63, 64, 65, 66, 74, 77, 81, 82, 83, 84, 85, 86, 87, 88, 89,
  90, 91, 94, 95, 96, 98, 99, 100, 101, 102, 104, 105, 106, 108, 109, 110,
]);
const GLOBULARS = new Set([
  2, 3, 4, 5, 9, 10, 12, 13, 14, 15, 19, 22, 28, 30, 53, 54, 55, 56, 62, 68, 69, 70, 71, 72, 75, 79,
  80, 92, 107,
]);
const NEBULAE = new Set([8, 16, 17, 20, 42, 43, 78]);
const PLANETARY = new Set([27, 57, 76, 97]);
const OTHER = new Set([24, 40, 73]);

/** What Messier object number n is, as we know it now. */
export function kindOf(n: number): Kind {
  if (GALAXIES.has(n)) return "galaxy";
  if (GLOBULARS.has(n)) return "globular";
  if (NEBULAE.has(n)) return "nebula";
  if (PLANETARY.has(n)) return "planetary";
  if (OTHER.has(n)) return "other";
  if (n === 1) return "remnant";
  return "open";
}

/** The year object n came on the list. */
export function listedIn(n: number): number {
  if (n <= 45) return 1774;
  if (n <= 68) return 1780;
  if (n <= 103) return 1781;
  return [1921, 1947, 1947, 1947, 1953, 1953, 1966][n - 104];
}

/** How many were on the list in a year, and how many of those are galaxies. */
export function listed(year: number): [all: number, galaxies: number] {
  let all = 0;
  let galaxies = 0;
  for (let n = 1; n <= 110; n++)
    if (listedIn(n) <= year) {
      all++;
      if (kindOf(n) === "galaxy") galaxies++;
    }
  return [all, galaxies];
}

/** The grid and the counts. */
export function messierOut(year: number, now: boolean): string {
  const colour = new Map(KINDS.map(([k, , , c]) => [k, c]));
  const cells = Array.from({ length: 110 }, (_, i) => {
    const n = i + 1;
    const kind = kindOf(n);
    const on = listedIn(n) <= year;
    const name = KINDS.find((k) => k[0] === kind) ?? KINDS[6];
    const style = on && now ? ` style="background:${colour.get(kind)};color:#0b1220"` : "";
    return `<span class="${on ? "mes-cell on" : "mes-cell"}"${style} title="M${n}${now ? `: ${tr(name[1], name[2])}` : ""}">${n}</span>`;
  }).join("");
  const [all, galaxies] = listed(year);
  const key = now
    ? `<div class="mis-key">${KINDS.map(([, no, en, c]) => `<span><i style="background:${c}"></i>${tr(no, en)}</span>`).join("")}</div>`
    : "";
  return `<div class="mes-grid">${cells}</div>${key}
    <table class="travel"><tr><td>${tr("På lista", "On the list")}</td><td>${all}</td></tr>
    <tr><td>${tr("Av dem galakser", "Of them galaxies")}</td><td>${now ? galaxies : tr("ingen visste", "nobody knew")}</td></tr></table>`;
}

/** The box. */
export function messierHtml(year: number, now: boolean): string {
  return `<div class="kicker spaced">${tr("Messiers liste", "Messier's list")}</div>
    <p class="muted">${tr(
      "Charles Messier jaktet kometer fra Paris. For ikke å bli lurt igjen skrev han ned de uklare flekkene på himmelen som ikke var kometer. Han visste ikke hva de var.",
      "Charles Messier hunted comets from Paris. So as not to be fooled again, he wrote down the fuzzy spots in the sky that were not comets. He did not know what they were.",
    )}</p>
    <label class="roche-slider"><span>${tr("Året", "The year")}</span><input type="range" min="1770" max="1970" step="1" value="${year}" data-messier/></label>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="messier-now" aria-pressed="${now}">${tr("Se dem med dagens øyne", "See them with today's eyes")}</button></div>
    <div data-messier-out>${messierOut(year, now)}</div>
    <p class="note">${tr(
      "De første 45 kom ut i 1774, og lista var på 103 i 1781. Nummer 104–110 ble lagt til mellom 1921 og 1966 av andre, ut fra notatene hans. At 40 av dem er galakser, visste ingen før Hubble i 1920-årene.",
      "The first 45 came out in 1774, and the list was at 103 by 1781. Numbers 104–110 were added between 1921 and 1966 by others, from his notes. That 40 of them are galaxies, nobody knew before Hubble in the 1920s.",
    )}</p>`;
}
