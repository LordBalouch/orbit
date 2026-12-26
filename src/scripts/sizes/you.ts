/* ORBIT, theme: sizes. You as the yardstick: type in your height, and every thing on the page
   is measured in you, in how long it would take you to walk across it, and in powers of ten. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const WALK = 5 / 3.6; // m/s, 5 km/h
const YEAR = 3.15576e7; // s
const UNIVERSE_AGE = 13.8e9; // years
const KEY = "orbit-height";
const DEFAULT_HEIGHT = 175; // cm

/** A height in centimetres, kept to what a person can be. */
export const heightOf = (cm: number): number =>
  Number.isFinite(cm) ? Math.max(40, Math.min(260, Math.round(cm))) : DEFAULT_HEIGHT;

export function savedHeight(): number {
  try {
    return heightOf(Number(localStorage.getItem(KEY) ?? DEFAULT_HEIGHT));
  } catch {
    return DEFAULT_HEIGHT;
  }
}

export function saveHeight(cm: number): void {
  try {
    localStorage.setItem(KEY, String(heightOf(cm)));
  } catch {
    // Private mode: the height lasts as long as the page.
  }
}

/** A count as words up to billions, then as a power of ten. */
export function countText(n: number): string {
  if (n < 0.01) {
    const e = Math.floor(Math.log10(n));
    const m = n / 10 ** e;
    return m >= 9.95 ? `10<sup>${e + 1}</sup>` : `${fmt1.format(m)}·10<sup>${e}</sup>`;
  }
  if (n < 1) return new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 }).format(n);
  if (n < 100) return fmt1.format(n);
  if (n < 1e6) return fmt.format(n);
  if (n < 1e9) return tr(`${fmt1.format(n / 1e6)} millioner`, `${fmt1.format(n / 1e6)} million`);
  if (n < 1e12) return tr(`${fmt1.format(n / 1e9)} milliarder`, `${fmt1.format(n / 1e9)} billion`);
  const e = Math.floor(Math.log10(n));
  const m = n / 10 ** e;
  return m >= 9.95 ? `10<sup>${e + 1}</sup>` : `${fmt1.format(m)}·10<sup>${e}</sup>`;
}

/** The thing measured in you. */
export function inYou(size: number, cm: number): string {
  const n = size / (cm / 100);
  if (n < 0.67)
    return tr(
      `Du er ${countText(1 / n)} ganger så høy.`,
      `You are ${countText(1 / n)} times as tall.`,
    );
  if (n < 1.5) return tr("Omtrent like stor som deg.", "About as big as you.");
  return tr(`${countText(n)} av deg på rad.`, `${countText(n)} of you in a row.`);
}

/** How long a walk across takes, at 5 km/h without stopping. */
export function walkText(size: number): string {
  const s = size / WALK;
  if (s < 1) return tr(`${countText(s)} sekunder`, `${countText(s)} seconds`);
  if (s < 90) return tr(`${fmt.format(s)} sekunder`, `${fmt.format(s)} seconds`);
  if (s < 90 * 60) return tr(`${fmt.format(s / 60)} minutter`, `${fmt.format(s / 60)} minutes`);
  if (s < 48 * 3600) return tr(`${fmt.format(s / 3600)} timer`, `${fmt.format(s / 3600)} hours`);
  if (s < 2 * YEAR) return tr(`${fmt.format(s / 86400)} dager`, `${fmt.format(s / 86400)} days`);
  const years = s / YEAR;
  const text = tr(`${countText(years)} år`, `${countText(years)} years`);
  if (years < UNIVERSE_AGE) return text;
  const ages = years / UNIVERSE_AGE;
  return tr(
    `${text}, ${countText(ages)} ganger universets alder`,
    `${text}, ${countText(ages)} times the age of the universe`,
  );
}

/** The power of ten a size sits at, in metres. */
export function powerText(size: number): string {
  const e = Math.floor(Math.log10(size) + 1e-9);
  return `10<sup>${e}</sup> m`;
}

/** The line on the card. */
export function youLine(size: number, cm: number): string {
  return `${inYou(size, cm)} ${tr("Å gå tvers over tar", "Walking across takes")} ${walkText(size)}. <span class="mono">${tr("Tierpotens", "Power of ten")} ${powerText(size)}</span>`;
}
