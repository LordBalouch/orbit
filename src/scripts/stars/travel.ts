/* ORBIT, level 3: travelling to the stars. How long the trip takes at the speed of light, with
   the fastest things we have built, and with ordinary ones; and with a ship of your own close
   to the speed of light, where the clocks on board run slow (special relativity), so the crew
   ages less than the people they left at home. Speeding up and slowing down are left out. */

import { LOCALE, tr } from "../shared/language.ts";

const C_KMS = 299792.458;
const one = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });

const WAYS: readonly (readonly [string, string, number])[] = [
  ["Lyset", "Light", C_KMS],
  ["Starshot, en plan (20 % av lysfarten)", "Starshot, a plan (20 % of light speed)", 0.2 * C_KMS],
  ["Parker Solar Probe, vår raskeste", "Parker Solar Probe, our fastest", 192],
  ["Voyager 1", "Voyager 1", 17],
  ["Passasjerfly", "Airliner", 900 / 3600],
  ["Bil i 100 km/t", "Car at 100 km/h", 100 / 3600],
  ["Til fots", "On foot", 5 / 3600],
];

/** Years to go `ly` light years at `kms`. */
export const travelYears = (ly: number, kms: number): number => (ly * C_KMS) / kms;

/** A number of years in words, from days to billions. */
export function yearsWords(y: number): string {
  if (y < 1) return tr(`${whole.format(y * 365.25)} døgn`, `${whole.format(y * 365.25)} days`);
  if (y < 100) return tr(`${one.format(y)} år`, `${one.format(y)} years`);
  if (y < 1e6) return tr(`${whole.format(y)} år`, `${whole.format(y)} years`);
  if (y < 1e9)
    return tr(`${two.format(y / 1e6)} millioner år`, `${two.format(y / 1e6)} million years`);
  return tr(`${two.format(y / 1e9)} milliarder år`, `${two.format(y / 1e9)} billion years`);
}

/** The ship's speed as a share of light's, from the slider (1–1000): from under 1 % to 99.9 %. */
export const betaOf = (v: number): number => 1 - 10 ** ((-3 * v) / 1000);

/** Years at home and years on board for a ship at `beta` times the speed of light. */
export function shipYears(ly: number, beta: number): { home: number; aboard: number } {
  const home = ly / beta;
  return { home, aboard: home * Math.sqrt(1 - beta * beta) };
}

export function shipOut(ly: number, beta: number): string {
  const t = shipYears(ly, beta);
  return `<p>${tr(
    `I <b>${one.format(beta * 100)} %</b> av lysfarten: ${yearsWords(t.home)} for dem hjemme, men bare <b>${yearsWords(t.aboard)}</b> om bord.`,
    `At <b>${one.format(beta * 100)} %</b> of light speed: ${yearsWords(t.home)} for those at home, but only <b>${yearsWords(t.aboard)}</b> on board.`,
  )}</p>`;
}

/** The section for a star `ly` light years away; `v` is the slider. */
export function travelHtml(ly: number, v: number): string {
  const rows = WAYS.map(([no, en, kms]) => {
    const y = travelYears(ly, kms);
    const generations = y / 25;
    return `<tr><td>${tr(no, en)}</td><td>${yearsWords(y)}${
      generations >= 4 && generations < 1e5
        ? `<br><small class="muted">${tr(`${whole.format(generations)} generasjoner`, `${whole.format(generations)} generations`)}</small>`
        : ""
    }</td></tr>`;
  }).join("");
  return `<div class="kicker spaced">${tr("Reis hit", "Travel here")}</div>
    <table class="travel"><tbody>${rows}</tbody></table>
    <label class="roche-slider">${tr("Ditt eget skip", "Your own ship")}
      <input type="range" data-ship min="1" max="1000" value="${v}"/></label>
    <div data-ship-out>${shipOut(ly, betaOf(v))}</div>
    <p class="note">${tr(
      "Nær lysfarten går klokkene om bord saktere (Einsteins spesielle relativitetsteori). Fra jorda måler vi alltid minst så mange år som avstanden i lysår. Akselerasjon og oppbremsing er ikke med.",
      "Close to the speed of light the clocks on board run slow (Einstein's special relativity). From the Earth we always measure at least as many years as the distance in light years. Speeding up and slowing down are left out.",
    )}</p>`;
}
