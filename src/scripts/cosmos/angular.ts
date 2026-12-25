/* ORBIT level 6: «Fjerne galakser ser større ut». A galaxy of the same size looks smaller the
   further out it is, but only up to a redshift of about 1.6. Beyond that it looks bigger again,
   because the light we see left it when the universe was small and the galaxy was close to us.
   The angle is set by where the galaxy was when the light left: the angular diameter distance,
   the comoving distance divided by 1 + z. */

import { LOCALE, tr } from "../shared/language.ts";
import { AGE, MLY_PER_MPC, comoving, lookback } from "./cosmology.ts";
import { sliderOfRedshift } from "./redshift.ts";
import { ageThen, gyrText, mpcText } from "./words.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const ARCSEC = 206264.806;
/** The galaxy: 100 000 light years across, like the Milky Way. */
const SIZE_LY = 1e5;

/** Where the source was when the light left it (Mpc): the angular diameter distance. */
export const distanceThen = (z: number): number => comoving(z) / (1 + z);

/** How big a galaxy of the Milky Way's size looks at redshift z, in arcseconds. */
export const arcsecOf = (z: number): number =>
  (SIZE_LY / (distanceThen(z) * MLY_PER_MPC * 1e6)) * ARCSEC;

/** The redshift where a galaxy looks smallest, and how small, found by stepping out in z. */
export const SMALLEST: { z: number; arcsec: number } = (() => {
  let best = { z: 0.1, arcsec: arcsecOf(0.1) };
  for (let z = 0.1; z < 5; z += 0.001) {
    const a = arcsecOf(z);
    if (a < best.arcsec) best = { z, arcsec: a };
  }
  return best;
})();

const zText = (z: number) => (z < 10 ? fmt2 : z < 100 ? fmt1 : fmt).format(z);

/** An angle as text: arcseconds, or arcminutes when it is big. */
const angleText = (arcsec: number) =>
  arcsec >= 120
    ? `${fmt1.format(arcsec / 60)} ${tr("bueminutter", "arcminutes")}`
    : `${(arcsec < 10 ? fmt1 : fmt).format(arcsec)} ${tr("buesekunder", "arcseconds")}`;

// The drawing: apparent size against redshift, on log(1 + z) and log(angle).
const W = 300;
const H = 150;
const LEFT = 34;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 26;
const Z_TOP = 1100;
const A_LOW = 2;
const A_HIGH = 2000;
const xOf = (z: number) => LEFT + ((W - LEFT - RIGHT) * Math.log10(1 + z)) / Math.log10(1 + Z_TOP);
const yOf = (arcsec: number) =>
  TOP +
  ((H - TOP - BOTTOM) * Math.log10(A_HIGH / Math.min(A_HIGH, Math.max(A_LOW, arcsec)))) /
    Math.log10(A_HIGH / A_LOW);

/** The curve, the smallest point and where the slider is. */
function angularSvg(z: number): string {
  const steps = 160;
  const points: string[] = [];
  for (let k = 0; k <= steps; k++) {
    const zk = 10 ** ((k / steps) * Math.log10(1 + Z_TOP)) - 1;
    if (zk < 0.02) continue;
    points.push(`${xOf(zk).toFixed(1)},${yOf(arcsecOf(zk)).toFixed(1)}`);
  }
  const ticksZ = [0.1, 1, 10, 100, 1000]
    .map(
      (t) =>
        `<line class="an-axis" x1="${xOf(t).toFixed(1)}" y1="${H - BOTTOM}" x2="${xOf(t).toFixed(1)}" y2="${H - BOTTOM + 3}"/><text class="an-tick" x="${xOf(t).toFixed(1)}" y="${H - BOTTOM + 12}">${fmt1.format(t)}</text>`,
    )
    .join("");
  const ticksA = [10, 100, 1000]
    .map(
      (t) =>
        `<text class="an-tick end" x="${LEFT - 4}" y="${(yOf(t) + 3).toFixed(1)}">${fmt.format(t)}″</text>`,
    )
    .join("");
  const sx = xOf(SMALLEST.z);
  const sy = yOf(SMALLEST.arcsec);
  return `<svg class="bh-angular" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Hvor stor en galakse ser ut mot rødforskyvningen", "How big a galaxy looks against redshift")}">
    <line class="an-axis" x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}"/>
    <line class="an-axis" x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${H - BOTTOM}"/>
    ${ticksZ}${ticksA}
    <polyline class="an-line" points="${points.join(" ")}"/>
    <circle class="an-min" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3"/>
    <text class="an-tick" x="${sx.toFixed(1)}" y="${(sy + 13).toFixed(1)}">${tr("minst", "smallest")}</text>
    <circle class="an-now" cx="${xOf(z).toFixed(1)}" cy="${yOf(arcsecOf(z)).toFixed(1)}" r="4.5"/>
    <text class="an-tick" x="${((LEFT + W - RIGHT) / 2).toFixed(1)}" y="${H - 2}">${tr("rødforskyvning z", "redshift z")}</text>
  </svg>`;
}

/** The numbers for the slider. */
export function angularOut(z: number): string {
  const a = arcsecOf(z);
  const t = lookback(z);
  const times = (x: number) => (x < 10 ? fmt1 : fmt).format(x);
  const bigger = a / SMALLEST.arcsec;
  // Under ten million years, «0 år» would hide it: give thousands of years.
  const young = AGE - t < 0.01;
  const age = young
    ? `${fmt.format(Math.round((AGE - t) * 1e6) * 1000)} ${tr("år", "years")}`
    : ageThen(t);
  const verdict =
    z < SMALLEST.z - 0.05
      ? tr(
          "Lenger ut ser den mindre ut, som du ville ventet.",
          "Further out it looks smaller, as you would expect.",
        )
      : z <= SMALLEST.z + 0.05
        ? tr(
            "Her ser den minst ut. Lenger ut blir den større igjen.",
            "Here it looks smallest. Further out it grows again.",
          )
        : z > 100
          ? tr(
              `Da fantes det ingen galakser ennå. Men noe på 100 000 lysår ville sett ${times(bigger)} ganger større ut enn ved z = ${fmt1.format(SMALLEST.z)}, fordi universet var ${times(1 + z)} ganger mindre.`,
              `There were no galaxies yet. But something 100,000 light years across would look ${times(bigger)} times bigger than at z = ${fmt1.format(SMALLEST.z)}, because the universe was ${times(1 + z)} times smaller.`,
            )
          : tr(
              `Den ser ${times(bigger)} ganger større ut enn ved z = ${fmt1.format(SMALLEST.z)}, selv om den er lenger unna nå. Lyset forlot den da universet var ${times(1 + z)} ganger mindre og galaksen var nærmere oss.`,
              `It looks ${times(bigger)} times bigger than at z = ${fmt1.format(SMALLEST.z)}, though it is further away now. The light left it when the universe was ${times(1 + z)} times smaller and the galaxy was closer to us.`,
            );
  return `${angularSvg(z)}
    <table class="travel">
      <tr><td>${tr("Rødforskyvning", "Redshift")}</td><td><b>z = ${zText(z)}</b></td></tr>
      <tr><td>${tr("Ser ut som", "Looks")}</td><td><b>${angleText(a)}</b></td></tr>
      <tr><td>${tr("Var da lyset dro", "Was when the light left")}</td><td><b>${mpcText(distanceThen(z))}</b> ${tr("unna", "away")}</td></tr>
      <tr><td>${tr("Er nå", "Is now")}</td><td><b>${mpcText(comoving(z))}</b> ${tr("unna", "away")}</td></tr>
      <tr><td>${tr("Lyset har reist", "The light has travelled")}</td><td><b>${gyrText(t)}</b></td></tr>
      <tr><td>${tr("Universet var da", "The universe was then")}</td><td><b>${age}</b></td></tr>
    </table>
    <p class="muted">${verdict}</p>`;
}

/** The presets: z and a name. */
const PRESETS: readonly (readonly [number, string])[] = [
  [0.1, tr("Nær", "Near")],
  [SMALLEST.z, tr("Minst", "Smallest")],
  [10.6, "GN-z11"],
  [14.18, "JADES-GS-z14-0"],
  [1089.9, tr("Bakgrunnsstrålingen", "The background radiation")],
];

/** The box in the overview. */
export function angularHtml(z: number): string {
  return `<div class="kicker spaced">${tr("Fjerne galakser ser større ut", "Far galaxies look bigger")}</div>
    <p class="muted">${tr(
      "Ta en galakse like stor som Melkeveien, 100 000 lysår på tvers, og flytt den utover. Først ser den mindre ut, som ventet. Men bortenfor en rødforskyvning på rundt 1,6 vokser den igjen. Vinkelen avgjøres av hvor langt unna den var da lyset dro, og jo lenger ut vi ser, jo mindre var universet da.",
      "Take a galaxy as big as the Milky Way, 100,000 light years across, and move it outwards. At first it looks smaller, as expected. But beyond a redshift of about 1.6 it grows again. The angle is set by how far away it was when the light left, and the further out we look, the smaller the universe was then.",
    )}</p>
    <label class="roche-slider">${tr("Rødforskyvning", "Redshift")}
      <input type="range" data-angular min="${sliderOfRedshift(0.02)}" max="1000" value="${sliderOfRedshift(z)}"/></label>
    <div class="row life-presets">${PRESETS.map(([pz, name]) => `<button type="button" class="btn ghost" data-act="angular" data-z="${pz}">${name}</button>`).join("")}</div>
    <div data-angular-out>${angularOut(z)}</div>
    <p class="note">${tr(
      "Ekte galakser var mindre før, så de fjerneste James Webb ser, er likevel bare noen tidels buesekund på tvers. Bakgrunnsstrålingen er med fordi flekkene i den ser store ut av samme grunn: da var hele det synlige universet rundt 41 millioner lysår unna oss.",
      "Real galaxies were smaller then, so the furthest ones James Webb sees are still only a few tenths of an arcsecond across. The background radiation is here because its spots look big for the same reason: back then the whole observable universe was about 41 million light years from us.",
    )}</p>`;
}
