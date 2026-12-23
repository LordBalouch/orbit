/* ORBIT level 4: «Stemmegaffelen». Hubble's sorting of the galaxies by shape (1926, drawn as a
   tuning fork in 1936): ellipticals on the handle, lenticulars where it forks, spirals with and
   without a bar on the two prongs, irregulars to the side. Each part is a button that shows only
   that type, as the legend does. The catalogues here do not tell barred spirals from the others,
   so both prongs pick the spirals. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE);

/** The groups, as in meta.json: 0 spirals, 1 ellipticals, 2 lenticulars and spheroidals, 3
    irregulars. */
const SPIRAL = 0;
const ELLIPTICAL = 1;
const LENTICULAR = 2;
const IRREGULAR = 3;

const ellipse = (x: number, y: number, rx: number, ry: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;

// A spiral seen face on: a core and two arms, wound tighter for Sa and looser for Sc, with a
// bar for the barred ones.
function spiral(x: number, y: number, open: number, bar: boolean): string {
  const arm = (turn: number) => {
    const points: string[] = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const r = (bar ? 4 : 2) + t * 9;
      const a = turn + t * (3.6 - open);
      points.push(`${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`);
    }
    return `<polyline class="tf-arm" points="${points.join(" ")}"/>`;
  };
  const middle = bar
    ? `<line class="tf-bar" x1="${x - 4}" y1="${y}" x2="${x + 4}" y2="${y}"/>`
    : ellipse(x, y, 2.5, 2.5);
  return `${middle}${arm(bar ? 0 : 0.3)}${arm(Math.PI + (bar ? 0 : 0.3))}`;
}

const text = (x: number, y: number, s: string) =>
  `<text class="tf-label" x="${x}" y="${y}" text-anchor="middle">${s}</text>`;

/** The tuning fork as an SVG, with the chosen type lit. */
function forkSvg(chosen: number | null): string {
  const part = (type: number, body: string, label: string) =>
    `<g class="tf-part${chosen === type ? " on" : ""}" data-act="fork" data-type="${type}">${body}${label}</g>`;
  return `<svg class="tuning-fork" viewBox="0 0 300 160" role="img" aria-label="${tr("Hubbles stemmegaffel", "Hubble's tuning fork")}">
    <path class="tf-line" d="M18 80 H150 M150 80 L178 40 H292 M150 80 L178 120 H292"/>
    ${part(ELLIPTICAL, `<rect class="tf-hit" x="6" y="62" width="118" height="44"/>${ellipse(22, 80, 11, 11)}${ellipse(60, 80, 12, 8)}${ellipse(98, 80, 13, 4.5)}`, `${text(22, 103, "E0")}${text(60, 103, "E3")}${text(98, 103, "E7")}`)}
    ${part(LENTICULAR, `<rect class="tf-hit" x="128" y="62" width="44" height="44"/>${ellipse(150, 80, 15, 4)}${ellipse(150, 80, 5, 3)}`, text(150, 103, "S0"))}
    ${part(
      SPIRAL,
      `<rect class="tf-hit" x="178" y="20" width="122" height="122"/>${[198, 236, 274].map((x, k) => spiral(x, 40, k * 1.1, false) + spiral(x, 120, k * 1.1, true)).join("")}`,
      `${["Sa", "Sb", "Sc"].map((s, k) => text(198 + 38 * k, 63, s)).join("")}${["SBa", "SBb", "SBc"].map((s, k) => text(198 + 38 * k, 143, s)).join("")}`,
    )}
    ${part(IRREGULAR, `<rect class="tf-hit" x="20" y="118" width="80" height="40"/>${ellipse(52, 134, 5, 3)}${ellipse(60, 129, 3, 2)}${ellipse(64, 137, 4, 2.5)}${ellipse(47, 129, 2, 2)}`, text(56, 154, tr("Irregulære", "Irregular")))}
  </svg>`;
}

/** The box: the fork, how many of each type, and Hubble's mistake. */
export function forkHtml(chosen: number | null, perGroup: readonly number[]): string {
  const count = (type: number, name: string) =>
    `<tr><td>${name}</td><td>${fmt.format(perGroup[type] ?? 0)}</td></tr>`;
  return `<div class="kicker spaced">${tr("Stemmegaffelen", "The tuning fork")}</div>
    <p class="muted">${tr(
      "Edwin Hubble sorterte galaksene etter formen i 1926: elliptiske på skaftet, linseformede der det deler seg, spiraler med og uten bjelke på de to grenene, og de irregulære for seg. Trykk på en del for å se bare de galaksene.",
      "Edwin Hubble sorted the galaxies by shape in 1926: ellipticals on the handle, lenticulars where it forks, spirals with and without a bar on the two prongs, and the irregulars on their own. Press a part to see only those galaxies.",
    )}</p>
    ${forkSvg(chosen)}
    <table class="travel">
      ${count(ELLIPTICAL, tr("Elliptiske", "Ellipticals"))}${count(LENTICULAR, tr("Linseformede og sfæroidale", "Lenticulars and spheroidals"))}${count(SPIRAL, tr("Spiraler", "Spirals"))}${count(IRREGULAR, tr("Irregulære", "Irregulars"))}
    </table>
    <p class="note">${tr(
      "Hubble trodde galaksene utviklet seg langs gaffelen, og derfor kalles de elliptiske fortsatt «tidlige» og spiralene «sene». Det er omvendt: spiraler som kolliderer, kan smelte sammen til en elliptisk. Melkeveien er en spiral med bjelke (SBbc), Andromeda en uten (Sb). Katalogene her skiller ikke mellom dem, så begge grenene viser alle spiralene. I nabolaget er de fleste små dverggalakser, irregulære og sfæroidale.",
      "Hubble thought the galaxies evolved along the fork, which is why ellipticals are still called «early» and spirals «late». It is the other way round: spirals that collide can merge into an elliptical. The Milky Way is a barred spiral (SBbc), Andromeda one without (Sb). The catalogues here do not tell them apart, so both prongs show all the spirals. In the neighbourhood most are small dwarf galaxies, irregular and spheroidal.",
    )}</p>`;
}
