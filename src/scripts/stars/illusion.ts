/* ORBIT, level 3: a constellation is an illusion. Seen from the Earth its stars lie on the same
   sky, as if on one sheet; from the side they turn out to be scattered at quite different
   distances, with nothing to do with each other. The camera first looks out from the Sun, then
   flies round to the side. */

import { tr } from "../shared/language.ts";

/** The constellations on offer: the IAU id in the line file, and the name. */
const SHAPES: readonly (readonly [string, string, string])[] = [
  ["Ori", "Orion", "Orion"],
  ["UMa", "Store bjørn", "Great Bear"],
  ["Cas", "Kassiopeia", "Cassiopeia"],
  ["Cyg", "Svanen", "Swan"],
  ["Sco", "Skorpionen", "Scorpion"],
  ["Cru", "Sydkorset", "Southern Cross"],
];

/** The lines of one constellation, two star indices each, picked out of all the lines. */
export function shapeSegments(all: ArrayLike<number>, stars: readonly number[]): number[] {
  const on = new Set(stars);
  const out: number[] = [];
  for (let k = 0; k + 1 < all.length; k += 2) {
    if (on.has(all[k]) && on.has(all[k + 1])) out.push(all[k], all[k + 1]);
  }
  return out;
}

/** A direction at right angles to the line of sight `c`, for the view from the side. */
export function sideOf(c: readonly number[]): number[] {
  const len = Math.hypot(c[0], c[1], c[2]) || 1;
  const u = [c[0] / len, c[1] / len, c[2] / len];
  // Across with the galactic pole, or with the x axis when looking at the pole.
  const ref = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const s = [
    u[1] * ref[2] - u[2] * ref[1],
    u[2] * ref[0] - u[0] * ref[2],
    u[0] * ref[1] - u[1] * ref[0],
  ];
  const l = Math.hypot(s[0], s[1], s[2]);
  return s.map((x) => x / l);
}

/** The section: the buttons, and for the chosen one its stars from near to far. */
export function illusionHtml(
  active: string | null,
  rows: readonly { pick: string; name: string; ly: number; distance: string }[],
): string {
  const chosen = SHAPES.find((s) => s[0] === active);
  let body = "";
  if (chosen && rows.length > 1) {
    const near = rows[0];
    const far = rows[rows.length - 1];
    const name = tr(chosen[1], chosen[2]);
    body = `<p>${tr(
      `I ${name} er den nærmeste stjernen <b>${near.name}</b>, ${near.distance} unna, og den fjerneste <b>${far.name}</b>, ${far.distance}: ${Math.round(far.ly / near.ly)} ganger lenger. De ser ut som en figur bare fordi vi ser dem fra akkurat her.`,
      `In the ${name} the nearest star is <b>${near.name}</b>, ${near.distance} away, and the farthest <b>${far.name}</b>, ${far.distance}: ${Math.round(far.ly / near.ly)} times farther. They look like a figure only because we see them from exactly here.`,
    )}</p>
      <ul class="list">${rows.map((r) => `<li><button type="button" data-pick="${r.pick}"><span>${r.name}</span><small>${r.distance}</small></button></li>`).join("")}</ul>
      <div class="row"><button type="button" class="btn ghost" data-act="shape-view">${tr("Fra sola igjen", "From the Sun again")}</button><button type="button" class="btn ghost" data-act="shape-off">${tr("Fjern", "Clear")}</button></div>`;
  }
  return `<div class="kicker spaced">${tr("Stjernebildet er en illusjon", "A constellation is an illusion")}</div>
    <p class="muted">${tr(
      "Velg et stjernebilde. Kameraet ser det fra sola, slik vi kjenner det, og flyr så ut til siden.",
      "Pick a constellation. The camera sees it from the Sun, as we know it, and then flies out to the side.",
    )}</p>
    <div class="row life-presets">${SHAPES.map(([id, no, en]) => `<button type="button" class="btn${id === active ? " primary" : " ghost"}" data-act="shape" data-id="${id}">${tr(no, en)}</button>`).join("")}</div>
    ${body}`;
}
