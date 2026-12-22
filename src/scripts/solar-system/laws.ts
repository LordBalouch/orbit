/* ORBIT, level 2: Kepler's three laws, seen. The orbits are ellipses with the Sun at one focus;
   a line from the Sun to the planet sweeps equal areas in equal times, so it rushes past the
   Sun and dawdles far out; and the square of the period goes as the cube of the size of the
   orbit. The second law shows best on a long comet, Halley's; the third is checked here on the
   planets' own numbers. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

type At = (jd: number) => Vector;

/** Spokes from the Sun to the body at `n` equal steps through one period from `from`: pairs
    of points for a line sketch, and the far ends for the dots. */
export function spokes(at: At, from: number, periodDays: number, n: number): Float32Array {
  const out = new Float32Array(n * 6);
  for (let k = 0; k < n; k++) out.set([0, 0, 0, ...at(from + (k * periodDays) / n)], k * 6);
  return out;
}

/** The path through one period, `n` points. */
export function onePeriod(at: At, from: number, periodDays: number, n = 720): Float32Array {
  const out = new Float32Array((n + 1) * 3);
  for (let k = 0; k <= n; k++) out.set(at(from + (k * periodDays) / n), k * 3);
  return out;
}

/** The share of the period an orbit of eccentricity `e` spends farther from the Sun than its
    mean distance a: where cos E < 0, which by Kepler's equation is 1/2 + e/π. */
export const timeFarOut = (e: number): number => 0.5 + e / Math.PI;

interface LawRow {
  name: string;
  /** Semi-major axis (AU) and period (years). */
  a: number;
  years: number;
}

/** A planet's period (years) from its mean longitude's rate (degrees a century). */
export const periodOf = (rateDegPerCentury: number): number => (100 * 360) / rateDegPerCentury;

const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** The section «Keplers tre lover»: the second law shown on a comet (`comet` its name, `e`,
    its period in years and the spokes), the third as a table. */
export function lawsHtml(
  rows: readonly LawRow[],
  comet: { name: string; e: number; years: number; spokes: number } | null,
  on: boolean,
): string {
  const table = rows
    .map(
      (r) =>
        `<tr><td>${r.name}</td><td>${nf2.format(r.a)}</td><td>${nf1.format(r.years)}</td><td>${nf3.format(r.years ** 2 / r.a ** 3)}</td></tr>`,
    )
    .join("");
  const second = comet
    ? `<p>${tr(
        `<b>2. Like flater på like tid.</b> En linje fra sola til kloden sveiper over like store flater på like lang tid. Derfor suser den forbi sola og sniker seg langt ute. Knappen tegner ${comet.name} med en eike for hvert ${nf1.format(comet.years / comet.spokes)} år: tett i tett langt ute, glissent nær sola. Den er lenger ute enn halvveis i ${nf0.format(timeFarOut(comet.e) * 100)} % av tiden.`,
        `<b>2. Equal areas in equal times.</b> A line from the Sun to the body sweeps equal areas in equal times. So it rushes past the Sun and dawdles far out. The button draws ${comet.name} with a spoke every ${nf1.format(comet.years / comet.spokes)} years: crowded far out, sparse near the Sun. It is farther out than halfway for ${nf0.format(timeFarOut(comet.e) * 100)}% of the time.`,
      )}</p>
      <button type="button" class="btn" data-act="laws" aria-pressed="${on}">${on ? tr("Skjul eikene", "Hide the spokes") : tr("Vis like tider", "Show equal times")}</button>`
    : "";
  return `<div class="kicker" style="margin-top:16px">${tr("Keplers tre lover", "Kepler's three laws")}</div>
    <p>${tr(
      "<b>1. Ellipser.</b> Banene er ellipser med sola i det ene brennpunktet. Se Kepler-knappen over.",
      "<b>1. Ellipses.</b> The orbits are ellipses with the Sun at one focus. See the Kepler button above.",
    )}</p>
    ${second}
    <p>${tr(
      "<b>3. Tid og avstand.</b> Omløpstiden i år, ganget med seg selv, er lik avstanden i AU ganget med seg selv to ganger. Sjekket på planetenes egne tall:",
      "<b>3. Time and distance.</b> The period in years, squared, equals the distance in AU, cubed. Checked on the planets' own numbers:",
    )}</p>
    <table class="laws"><thead><tr><th></th><th>a (AU)</th><th>T (${tr("år", "yr")})</th><th>T²/a³</th></tr></thead><tbody>${table}</tbody></table>`;
}
