/* ORBIT level 5: «Fra blå til rød». In 1980 Alan Dressler sorted 6,000 galaxies in 55 clusters by
   shape and by how crowded their neighbourhood was. The more crowded, the fewer spirals and the
   more elliptical and lens-shaped (S0) galaxies: in empty space about seven in ten are spirals,
   in the middle of a rich cluster only one in ten. Spirals make new stars and look blue; the
   others have used up or lost their gas and look red. The shares here are read roughly off
   Dressler's figure 4, against the number of galaxies per square megaparsec. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

/** log₁₀ of galaxies per Mpc², and the shares of elliptical, S0 and spiral. */
const TABLE: readonly (readonly [number, number, number, number])[] = [
  [-1, 0.1, 0.2, 0.7],
  [0, 0.12, 0.28, 0.6],
  [1, 0.15, 0.38, 0.47],
  [2, 0.25, 0.45, 0.3],
  [2.6, 0.4, 0.48, 0.12],
];

/** The slider (0–100) as log density. */
export const densityOf = (s: number): number => -1 + (3.6 * s) / 100;

/** The shares of elliptical, S0 and spiral at a log density. */
export function sharesAt(logRho: number): [number, number, number] {
  const x = Math.max(TABLE[0][0], Math.min(TABLE[TABLE.length - 1][0], logRho));
  let k = 0;
  while (k < TABLE.length - 2 && x > TABLE[k + 1][0]) k++;
  const [x0, e0, s0, p0] = TABLE[k];
  const [x1, e1, s1, p1] = TABLE[k + 1];
  const f = (x - x0) / (x1 - x0);
  const e = e0 + f * (e1 - e0);
  const s = s0 + f * (s1 - s0);
  const p = p0 + f * (p1 - p0);
  const sum = e + s + p;
  return [e / sum, s / sum, p / sum];
}

/** Whole galaxies out of 100 that add up to 100. */
export function hundredOf(shares: [number, number, number]): [number, number, number] {
  const raw = shares.map((v) => v * 100);
  const out = raw.map(Math.floor) as [number, number, number];
  const order = [0, 1, 2].sort(
    (a, b) => raw[b] - Math.floor(raw[b]) - (raw[a] - Math.floor(raw[a])),
  );
  for (let k = 0; out[0] + out[1] + out[2] < 100; k++) out[order[k % 3]]++;
  return out;
}

const PLACE: readonly (readonly [number, string, string])[] = [
  [0, "tomt rom", "empty space"],
  [1, "en gruppe som vår", "a group like ours"],
  [2, "utkanten av en hop", "the outskirts of a cluster"],
  [2.4, "midten av en rik hop", "the middle of a rich cluster"],
];

const placeAt = (logRho: number) => {
  let name = PLACE[0];
  for (const p of PLACE) if (logRho >= p[0] - 0.4) name = p;
  return tr(name[1], name[2]);
};

function icon(kind: number, x: number, y: number): string {
  if (kind === 0) return `<ellipse class="dr-e" cx="${x}" cy="${y}" rx="8" ry="6"/>`;
  if (kind === 1)
    return `<ellipse class="dr-s0" cx="${x}" cy="${y}" rx="9" ry="3.5"/><circle class="dr-s0c" cx="${x}" cy="${y}" r="2.6"/>`;
  return `<circle class="dr-sc" cx="${x}" cy="${y}" r="2.2"/><path class="dr-sp" d="M ${x} ${y} q 6 -1 7 -6 M ${x} ${y} q -6 1 -7 6"/>`;
}

/** The live part: a hundred galaxies by shape. */
export function dresslerOut(s: number): string {
  const rho = densityOf(s);
  const n = hundredOf(sharesAt(rho));
  const kinds = [
    ...Array(n[0]).fill(0),
    ...Array(n[1]).fill(1),
    ...Array(n[2]).fill(2),
  ] as number[];
  const icons = kinds
    .map((k, i) => icon(k, 14 + (i % 10) * 27, 12 + Math.floor(i / 10) * 22))
    .join("");
  return `<svg class="dr-pic" viewBox="0 0 274 222" role="img" aria-label="${tr("Hundre galakser etter form", "A hundred galaxies by shape")}">${icons}</svg>
    <p>${tr(
      `I ${placeAt(rho)}, med rundt ${fmt.format(10 ** rho)} galakser per kvadrat-megaparsek: <b class="dr-te">${n[0]} elliptiske</b>, <b class="dr-ts0">${n[1]} linseformede (S0)</b> og <b class="dr-tsp">${n[2]} spiraler</b>.`,
      `In ${placeAt(rho)}, with about ${fmt.format(10 ** rho)} galaxies per square megaparsec: <b class="dr-te">${n[0]} elliptical</b>, <b class="dr-ts0">${n[1]} lens-shaped (S0)</b> and <b class="dr-tsp">${n[2]} spirals</b>.`,
    )}</p>`;
}

/** The box. */
export function dresslerHtml(s: number): string {
  return `<div class="kicker spaced">${tr("Fra blå til rød", "From blue to red")}</div>
    <p class="muted">${tr(
      "Hvor en galakse bor, bestemmer hvordan den ser ut. I tomt rom er de fleste blå spiraler som lager nye stjerner. Jo tettere naboene står, jo flere er røde og døde: elliptiske og linseformede galakser som har brukt opp eller mistet gassen sin. Dra inn mot midten av en hop.",
      "Where a galaxy lives decides what it looks like. In empty space most are blue spirals making new stars. The closer the neighbours, the more are red and dead: elliptical and lens-shaped galaxies that have used up or lost their gas. Drag in towards the middle of a cluster.",
    )}</p>
    <label class="roche-slider">${tr("Fra tomt rom til midten av en hop", "From empty space to the middle of a cluster")}
      <input type="range" data-dressler min="0" max="100" value="${s}"/></label>
    <div data-dressler-out>${dresslerOut(s)}</div>
    <p class="note">${tr(
      "Dressler 1980: 6 000 galakser i 55 hoper. Andelene er lest omtrentlig av figuren hans. Hvorfor: gassen rives av (se Maneter i hopen), galakser kolliderer og smelter sammen, og nær andre galakser blir det ikke tilført ny gass.",
      "Dressler 1980: 6,000 galaxies in 55 clusters. The shares are read roughly off his figure. Why: the gas is torn off (see Jellyfish in the cluster), galaxies collide and merge, and near other galaxies no new gas flows in.",
    )}</p>`;
}
