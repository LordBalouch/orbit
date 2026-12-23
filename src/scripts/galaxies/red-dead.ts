/* ORBIT level 4: «Rød og død». Galaxies that have stopped making stars: with no new blue stars
   they turn yellow and red. The nearby galaxies on a chart of stars (from the K light, as in
   haloes.ts) against hydrogen gas per sun of stars (the HI masses in the data). A galaxy counts
   as red and dead if its type is elliptical, lenticular or spheroidal (T ≤ 0), or if it has less
   than a hundredth of a sun of gas per sun of stars. Galaxies with no gas measurement sit on a
   band at the bottom. A button shows only them in 3D. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const DEAD_RATIO = -2; // log10 of gas per star

/** log10 of gas per sun of stars, or null if no gas was measured. */
export const gasRatio = (logHydrogen: number | null, stars: number): number | null =>
  logHydrogen === null ? null : logHydrogen - Math.log10(stars);

export const isDead = (typeT: number | null, ratio: number | null): boolean =>
  (typeT !== null && typeT <= 0) || (ratio !== null && ratio < DEAD_RATIO);

interface Point {
  /** log10 of the stars */
  stars: number;
  ratio: number | null;
  dead: boolean;
}

const W = 300;
const H = 200;
const X0 = 5.5;
const X1 = 11.5;
const Y0 = -6;
const Y1 = 2;
const px = (v: number) => 30 + ((v - X0) / (X1 - X0)) * (W - 40);
const py = (v: number) => 10 + ((Y1 - v) / (Y1 - Y0)) * (H - 50);

function chart(points: Point[]): string {
  const dots = points
    .filter((p) => p.stars >= X0 && p.stars <= X1)
    .map((p) => {
      const y = p.ratio === null ? H - 24 : py(Math.max(Y0, Math.min(Y1, p.ratio)));
      return `<circle cx="${px(p.stars).toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" class="${p.dead ? "rd-dead" : "rd-alive"}"/>`;
    })
    .join("");
  const yTicks = [-4, -2, 0, 2]
    .map(
      (v) =>
        `<text x="26" y="${py(v) + 3}" text-anchor="end" class="rc-tick">${{ "-4": "10⁻⁴", "-2": "10⁻²", "0": "1", "2": "100" }[String(v)]}</text>`,
    )
    .join("");
  const xTicks = [6, 8, 10]
    .map(
      (v) =>
        `<text x="${px(v)}" y="${H - 4}" text-anchor="middle" class="rc-tick">10${["⁶", "⁸", "¹⁰"][(v - 6) / 2]}</text>`,
    )
    .join("");
  return `<svg class="tf-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Gass mot stjerner", "Gas against stars")}">
    <line x1="30" x2="${W - 10}" y1="${py(DEAD_RATIO)}" y2="${py(DEAD_RATIO)}" class="rd-line"/>
    <line x1="30" x2="${W - 10}" y1="${H - 30}" y2="${H - 30}" class="rd-line"/>
    ${dots}${yTicks}${xTicks}
    <text x="${W - 10}" y="${py(DEAD_RATIO) + 11}" text-anchor="end" class="rc-tick">${tr("lite gass", "little gas")}</text>
    <text x="34" y="${H - 34}" class="rc-tick">${tr("gass ikke målt ↓", "gas not measured ↓")}</text>
    <text x="70" y="18" class="rc-tick">${tr("gass per sol av stjerner", "gas per sun of stars")}</text>
    <text x="${W - 10}" y="${H - 34}" text-anchor="end" class="rc-tick">${tr("stjerner, soler →", "stars, suns →")}</text></svg>`;
}

/** The box. */
export function redDeadHtml(points: Point[], on: boolean): string {
  const dead = points.filter((p) => p.dead).length;
  return `<div class="kicker spaced">${tr("Rød og død", "Red and dead")}</div>
    <p class="muted">${tr(
      "Noen galakser har sluttet å lage stjerner. Uten nye, blå stjerner blir de gule og røde. Gassen kan være brukt opp, blåst ut av det svarte hullet i midten, eller strøket av når galaksen farer gjennom den varme gassen i en hop.",
      "Some galaxies have stopped making stars. With no new blue stars they turn yellow and red. The gas may be used up, blown out by the black hole in the middle, or stripped off as the galaxy rushes through the hot gas of a cluster.",
    )}</p>
    ${chart(points)}
    <p class="note">${tr(
      `<span class="rd-key dead">●</span> ${fmt.format(dead)} røde og døde, <span class="rd-key alive">●</span> ${fmt.format(points.length - dead)} som fortsatt lager stjerner. De små døde dvergene rundt Melkeveien har mistet gassen sin til den varme gassen rundt Melkeveien.`,
      `<span class="rd-key dead">●</span> ${fmt.format(dead)} red and dead, <span class="rd-key alive">●</span> ${fmt.format(points.length - dead)} still making stars. The small dead dwarfs round the Milky Way lost their gas to the hot gas round the Milky Way.`,
    )}</p>
    <div class="row life-presets"><button type="button" class="btn ghost" data-act="red-dead" aria-pressed="${on}">${tr("Vis bare de røde og døde", "Show only the red and dead")}</button></div>`;
}
