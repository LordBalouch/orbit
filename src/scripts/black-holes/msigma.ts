/* ORBIT, black holes: «Hull og galakse vokser sammen». The mass of the hole in the middle of a
   galaxy against how fast the stars round the middle move (σ): the heavier the hole, the faster the
   stars, though the hole itself pulls on almost none of them. Holes and galaxies must have grown
   together. The points are the galaxies in van den Bosch (2016) with a measured mass and σ; the line
   is Kormendy & Ho (2013), M = 3.09·10⁸ (σ / 200 km/s)^4.38, and the slope of a straight fit to the
   points here is given too. The Milky Way: 4.3 million solar masses, σ about 105 km/s. */

import { LOCALE, tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";
import type { GalaxyHole } from "./data.ts";

const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmtS = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

export interface SigmaPoint {
  name: string;
  logSigma: number;
  logMass: number;
}

/** The galaxies with a measured mass and σ, and the Milky Way first. */
export function sigmaPoints(galaxies: GalaxyHole[]): SigmaPoint[] {
  const milkyWay: SigmaPoint = {
    name: tr("Melkeveien (Sgr A*)", "The Milky Way (Sgr A*)"),
    logSigma: Math.log10(105),
    logMass: Math.log10(4.3e6),
  };
  return [
    milkyWay,
    ...galaxies
      .filter((g) => !g.upperLimit && g.logSigma !== undefined)
      .map((g) => ({ name: g.name, logSigma: g.logSigma!, logMass: g.logMass })),
  ];
}

/** Kormendy & Ho (2013): log of the mass for log σ. */
export const kormendyHo = (logSigma: number): number =>
  Math.log10(3.09e8) + 4.38 * (logSigma - Math.log10(200));

/** A straight least-squares fit of log M on log σ: [slope, intercept]. */
export function fitLine(points: SigmaPoint[]): [number, number] {
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.logSigma, 0) / n;
  const my = points.reduce((s, p) => s + p.logMass, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (const p of points) {
    sxy += (p.logSigma - mx) * (p.logMass - my);
    sxx += (p.logSigma - mx) ** 2;
  }
  const slope = sxy / sxx;
  return [slope, my - slope * mx];
}

const W = 320;
const H = 210;
const LEFT = 30;
const RIGHT = 8;
const TOP = 10;
const BOTTOM = 28;
const X_LOW = Math.log10(30);
const X_HIGH = Math.log10(450);
const Y_LOW = 4.5;
const Y_HIGH = 11;
const xOf = (l: number) => LEFT + ((W - LEFT - RIGHT) * (l - X_LOW)) / (X_HIGH - X_LOW);
const yOf = (l: number) => H - BOTTOM - ((H - TOP - BOTTOM) * (l - Y_LOW)) / (Y_HIGH - Y_LOW);

function msigmaSvg(points: SigmaPoint[], chosen: number): string {
  const line = `M${xOf(X_LOW).toFixed(1)},${yOf(kormendyHo(X_LOW)).toFixed(1)}L${xOf(X_HIGH).toFixed(1)},${yOf(kormendyHo(X_HIGH)).toFixed(1)}`;
  const dots = points
    .map(
      (p, k) =>
        `<circle cx="${xOf(p.logSigma).toFixed(1)}" cy="${yOf(p.logMass).toFixed(1)}" r="${k === chosen ? 5 : k === 0 ? 4.5 : 2.6}" class="${k === chosen ? "ms-dot on" : k === 0 ? "ms-dot ours" : "ms-dot"}" data-act="msigma" data-k="${k}"><title>${escapeHtml(p.name)}</title></circle>`,
    )
    .join("");
  const ticksX = [50, 100, 200, 400]
    .map(
      (v) =>
        `<text x="${xOf(Math.log10(v)).toFixed(1)}" y="${H - BOTTOM + 11}" class="ms-tick">${v}</text>`,
    )
    .join("");
  const ticksY = [5, 7, 9, 11]
    .map(
      (l) =>
        `<text x="${LEFT - 4}" y="${(yOf(l) + 3).toFixed(1)}" class="ms-tick end">10<tspan dy="-4" font-size="7">${l}</tspan></text>`,
    )
    .join("");
  return `<svg class="bh-msigma" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Massen til hullet mot farten til stjernene", "The mass of the hole against the speed of the stars")}">
    <line x1="${LEFT}" y1="${H - BOTTOM}" x2="${W - RIGHT}" y2="${H - BOTTOM}" class="ms-axis"/>
    <line x1="${LEFT}" y1="${TOP}" x2="${LEFT}" y2="${H - BOTTOM}" class="ms-axis"/>
    <path d="${line}" class="ms-line"/>${dots}${ticksX}${ticksY}
    <text x="${(LEFT + W - RIGHT) / 2}" y="${H - 4}" class="ms-tick">${tr("farten til stjernene rundt midten, km/s", "speed of the stars round the middle, km/s")}</text>
    <text x="${LEFT + 4}" y="${TOP + 8}" class="ms-tick start">${tr("hullet, solmasser", "the hole, solar masses")}</text></svg>`;
}

function massText(m: number): string {
  if (m >= 1e9) return tr(`${fmtS.format(m / 1e9)} milliarder`, `${fmtS.format(m / 1e9)} billion`);
  return tr(`${fmtS.format(m / 1e6)} millioner`, `${fmtS.format(m / 1e6)} million`);
}

/** The live part. */
export function msigmaOut(points: SigmaPoint[], chosen: number): string {
  const p = points[chosen];
  const [slope] = fitLine(points.slice(1));
  const off = 10 ** (p.logMass - kormendyHo(p.logSigma));
  return `${msigmaSvg(points, chosen)}
    <p><b>${escapeHtml(p.name)}</b> · ${tr(
      `hullet veier ${massText(10 ** p.logMass)} solmasser, og stjernene rundt midten farer med ${fmt0.format(10 ** p.logSigma)} km/s. Det er ${off >= 1 ? `${fmt1.format(off)} ganger tyngre` : `${fmt1.format(1 / off)} ganger lettere`} enn linja sier.`,
      `the hole weighs ${massText(10 ** p.logMass)} solar masses, and the stars round the middle move at ${fmt0.format(10 ** p.logSigma)} km/s. That is ${off >= 1 ? `${fmt1.format(off)} times heavier` : `${fmt1.format(1 / off)} times lighter`} than the line says.`,
    )}</p>
    <p class="muted">${tr(
      `${fmt0.format(points.length - 1)} galakser. Dobbelt så stor fart gir rundt ${fmt0.format(2 ** slope)} ganger så tungt hull: massen går som farten opphøyd i ${fmt1.format(slope)} i dataene her.`,
      `${fmt0.format(points.length - 1)} galaxies. Twice the speed gives a hole about ${fmt0.format(2 ** slope)} times as heavy: the mass goes as the speed to the power ${fmt1.format(slope)} in the data here.`,
    )}</p>`;
}

/** The box; the picture is filled in when the galaxies have loaded. */
export function msigmaHtml(): string {
  return `<div class="kicker spaced">${tr("Hull og galakse vokser sammen", "Hole and galaxy grow together")}</div>
    <p class="muted">${tr(
      "Jo tyngre hullet i midten er, jo fortere farer stjernene rundt midten av galaksen, selv om hullet bare drar i noen få av dem. Hullet er en tusendel av massen der. Hull og galakse må ha vokst sammen. Trykk på en galakse.",
      "The heavier the hole in the middle, the faster the stars round the middle of the galaxy move, though the hole pulls on only a few of them. The hole is a thousandth of the mass there. Hole and galaxy must have grown together. Tap a galaxy.",
    )}</p>
    <div data-msigma-out><p class="muted">${tr("Laster …", "Loading …")}</p></div>
    <p class="note">${tr(
      "Massene og farten fra van den Bosch (2016), bare de med målt masse. Linja er Kormendy og Ho (2013). Den store spredningen nederst er galakser uten en klassisk kule i midten, som Melkeveien.",
      "Masses and speeds from van den Bosch (2016), only those with a measured mass. The line is Kormendy and Ho (2013). The wide spread at the bottom is galaxies without a classical bulge in the middle, like the Milky Way.",
    )}</p>`;
}
