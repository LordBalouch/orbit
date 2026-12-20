/* ORBIT level 3: names, colours and words for the stars and planets. */

import { lin } from "../solar-system/scene.ts";
import { fmt } from "../shared/explorer.ts";
import { EN, LOCALE, tr } from "../shared/language.ts";
import { LY_PER_PC } from "./catalogue.ts";

const fmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt3 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });

export const LIGHT_YEARS = tr("lysår", "light years");
export const PLANETS = tr("planeter", "planets");
export const planetsWord = (n: number) => (n === 1 ? "planet" : PLANETS);

/** The star types, by index (as pipeline/stars.ts sorts them), and their colours. */
export const TYPE_NAMES = EN
  ? ["B and hotter", "A", "F", "G (like the Sun)", "K", "M and cooler", "Giants", "White dwarfs"]
  : ["B og varmere", "A", "F", "G (som sola)", "K", "M og kaldere", "Kjemper", "Hvite dverger"];
/** One star of each type. */
export const TYPE_ONE = EN
  ? [
      "Hot blue star",
      "White star (A)",
      "Yellow-white star (F)",
      "Yellow star (G), like the Sun",
      "Orange dwarf (K)",
      "Red dwarf (M)",
      "Giant",
      "White dwarf",
    ]
  : [
      "Varm blå stjerne",
      "Hvit stjerne (A)",
      "Gulhvit stjerne (F)",
      "Gul stjerne (G), som sola",
      "Oransje dverg (K)",
      "Rød dverg (M)",
      "Kjempe",
      "Hvit dverg",
    ];
export const TYPE_COLORS = [
  "#9bb2ff",
  "#cad7ff",
  "#f8f7ff",
  "#fff1d6",
  "#ffcc8f",
  "#ff9a50",
  "#ffb46b",
  "#b9d3ff",
];
/** How the planets were found, by the method index in the files, and their colours. */
export const METHOD_NAMES = EN
  ? ["Transit", "Radial velocity", "Microlensing", "Direct imaging", "Other"]
  : ["Transitt", "Radialhastighet", "Mikrolinsing", "Direkte avbildning", "Andre"];
export const METHOD_COLORS = ["#22d3ee", "#f59e0b", "#a78bfa", "#fb7185", "#64748b"];

// Star colours by BP-RP (after Mitchell Charity's blackbody colours of stars).
const COLOR_STOPS: readonly (readonly [number, string])[] = [
  [-0.4, "#9bb2ff"],
  [-0.1, "#aabfff"],
  [0, "#cad7ff"],
  [0.37, "#f8f7ff"],
  [0.73, "#fff4ea"],
  [0.98, "#ffe5c6"],
  [1.4, "#ffcc8f"],
  [1.84, "#ffb46b"],
  [2.6, "#ff9a50"],
  [3.5, "#ff7f3f"],
  [4.5, "#ff6a3a"],
];

/** A star's colour (linear RGB) from its BP-RP colour index. */
export function starColor(c: number): number[] {
  let k = 0;
  while (k < COLOR_STOPS.length - 2 && c > COLOR_STOPS[k + 1][0]) k++;
  const [c0, h0] = COLOR_STOPS[k];
  const [c1, h1] = COLOR_STOPS[k + 1];
  const f = Math.max(0, Math.min(1, (c - c0) / (c1 - c0)));
  const a = lin(h0);
  const b = lin(h1);
  return [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * f);
}

/** Surface temperature from colour (Mucciarelli & Bellazzini 2020, dwarfs, 0.39 < BP-RP <
    1.5); outside that range only a rough guess. */
export function temperature(c: number): { kelvin: number; sure: boolean } {
  return { kelvin: 5040 / (0.4929 + 0.5092 * c - 0.0353 * c * c), sure: c > 0.39 && c < 1.5 };
}

/** The calendar year y falls in: 2026.96 is still 2026. Year 0 is 1 BC (astronomical years). */
export function yearText(y: number): string {
  const year = Math.floor(y);
  return year >= 1
    ? `${tr("år", "year")} ${year > 9999 ? fmt.format(year) : year}`
    : `${fmt.format(1 - year)} ${tr("f.Kr.", "BC")}`;
}

/** A distance in parsecs, in light years. */
export const lightYears = (pc: number) =>
  pc * LY_PER_PC < 10
    ? `${fmt2.format(pc * LY_PER_PC)} ${LIGHT_YEARS}`
    : `${fmt.format(Math.round(pc * LY_PER_PC))} ${LIGHT_YEARS}`;

/** "in 3 000 years" or "3 000 years ago" */
export const inYears = (dy: number) =>
  dy > 0
    ? tr(`om ${fmt.format(Math.round(dy))} år`, `in ${fmt.format(Math.round(dy))} years`)
    : tr(`for ${fmt.format(Math.round(-dy))} år siden`, `${fmt.format(Math.round(-dy))} years ago`);

const SUN_WORD = tr("sola", "the Sun");
/** Luminosity relative to the Sun's, from the absolute magnitude (G). */
export const luminosity = (magnitude: number, sun: number) => 10 ** (-0.4 * (magnitude - sun));
export const luminosityText = (x: number) =>
  x >= 10
    ? `${fmt.format(Math.round(x))} × ${SUN_WORD}`
    : x >= 0.01
      ? `${fmt3.format(x)} × ${SUN_WORD}`
      : `1/${fmt.format(Math.round(1 / x))} ${tr("av sola", "of the Sun")}`;
