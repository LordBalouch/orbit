/* ORBIT, theme: stars. Your age in the universe: type in your birthday and see how far the light
   from that day has come, which stars it has reached, which star you see as it was when you were
   born, and how far you have travelled with the Earth and the Sun since. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt3 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 3 });
const YEAR_MS = 365.25 * 86400e3;
const EARTH_KM_PER_YEAR = 2 * Math.PI * 1.495978707e8; // once round the Sun
const SUN_KM_S = 230; // round the Milky Way
const LIGHT_YEAR_KM = 9.4607e12;
const GALACTIC_YEAR = 230e6;
const KEY = "orbit-birth";
const EXAMPLE = "2000-01-01";

interface Star {
  name: string;
  ly: number;
}
interface BirthInfo {
  inside: number;
  seenAsBorn: Star | null;
  next: Star | null;
}

/** A birthday as a date, or null if it is not one or not yet. */
export function parseBirth(iso: string, now: Date): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(date.getTime()) || date > now || date.getUTCFullYear() < 1900) return null;
  return date;
}

export const ageYears = (birth: Date, now: Date): number =>
  (now.getTime() - birth.getTime()) / YEAR_MS;

/** How far you have gone with the Earth round the Sun, in km, and with the Sun, in light years. */
export const travelled = (age: number): { earthKm: number; sunLy: number } => ({
  earthKm: age * EARTH_KM_PER_YEAR,
  sunLy: (SUN_KM_S * age * YEAR_MS) / 1000 / LIGHT_YEAR_KM,
});

/** The stars that matter for an age: how many the light has reached, the named one nearest the
    age (its light left when you were born), and the next named one the light will reach. */
export function birthInfo(age: number, stars: readonly Star[], all: readonly number[]): BirthInfo {
  let seenAsBorn: Star | null = null;
  let next: Star | null = null;
  for (const s of stars) {
    if (!seenAsBorn || Math.abs(s.ly - age) < Math.abs(seenAsBorn.ly - age)) seenAsBorn = s;
  }
  const from = Math.max(age, seenAsBorn?.ly ?? 0);
  for (const s of stars) if (s.ly > from && (!next || s.ly < next.ly)) next = s;
  return { inside: all.filter((ly) => ly < age).length, seenAsBorn, next };
}

export function savedBirth(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveBirth(iso: string): void {
  try {
    localStorage.setItem(KEY, iso);
  } catch {
    // Private mode: the date lasts as long as the page.
  }
}

/** The date to use: yours if you gave one, else the example. */
export const birthOrExample = (iso: string, now: Date): Date =>
  parseBirth(iso, now) ?? (parseBirth(EXAMPLE, now) as Date);

const yearsText = (y: number) => tr(`${fmt1.format(y)} år`, `${fmt1.format(y)} years`);

/** The lines that change with the date. */
export function birthOut(age: number, info: BirthInfo, example: boolean): string {
  const { earthKm, sunLy } = travelled(age);
  const lines = [
    tr(
      `Lyset fra dagen du ble født er ${fmt1.format(age)} lysår unna nå. Inni boblen er ${fmt.format(info.inside)} stjerner.`,
      `The light from the day you were born is ${fmt1.format(age)} light years away now. Inside the bubble are ${fmt.format(info.inside)} stars.`,
    ),
  ];
  if (info.seenAsBorn)
    lines.push(
      tr(
        `<b>${info.seenAsBorn.name}</b> er ${fmt1.format(info.seenAsBorn.ly)} lysår unna. Lyset du ser fra den i kveld dro omtrent da du ble født.`,
        `<b>${info.seenAsBorn.name}</b> is ${fmt1.format(info.seenAsBorn.ly)} light years away. The light you see from it tonight left about when you were born.`,
      ),
    );
  if (info.next)
    lines.push(
      tr(
        `Neste: lyset fra fødselen din når <b>${info.next.name}</b> om ${yearsText(info.next.ly - age)}.`,
        `Next: the light from your birth reaches <b>${info.next.name}</b> in ${yearsText(info.next.ly - age)}.`,
      ),
    );
  lines.push(
    tr(
      `Du har gått ${fmt.format(Math.floor(age))} runder rundt sola, ${fmt1.format(earthKm / 1e9)} milliarder km. Med sola har du reist ${fmt3.format(sunLy)} lysår rundt Melkeveien, ${fmt3.format((age / GALACTIC_YEAR) * 1e6)} milliontedeler av en runde.`,
      `You have gone ${fmt.format(Math.floor(age))} times round the Sun, ${fmt1.format(earthKm / 1e9)} billion km. With the Sun you have travelled ${fmt3.format(sunLy)} light years round the Milky Way, ${fmt3.format((age / GALACTIC_YEAR) * 1e6)} millionths of a lap.`,
    ),
  );
  if (example)
    lines.unshift(
      `<span class="muted">${tr("Eksempel: født 1. januar 2000. Skriv inn din egen dato.", "Example: born 1 January 2000. Type in your own date.")}</span>`,
    );
  return lines.map((l) => `<p>${l}</p>`).join("");
}

/** The box. */
export function birthHtml(iso: string, out: string): string {
  return `<div class="kicker spaced">${tr("Din alder i universet", "Your age in the universe")}</div>
    <label class="birth">${tr("Født", "Born")} <input type="date" data-birth value="${parseBirth(iso, new Date()) ? iso : ""}" max="${new Date().toISOString().slice(0, 10)}" min="1900-01-01"/></label>
    <div data-birth-out>${out}</div>`;
}
