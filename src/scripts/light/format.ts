/* ORBIT, theme: light. Numbers as people read them: wavelengths in pm to m, frequencies in Hz to
   EHz, and very big numbers with a power of ten. */

import { LOCALE } from "../shared/language.ts";

const three = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });

/** A length with the unit that suits it: 656 nm, 21 cm. */
export function length(metres: number): string {
  const units: readonly (readonly [number, string])[] = [
    [1, "m"],
    [1e-2, "cm"],
    [1e-3, "mm"],
    [1e-6, "µm"],
    [1e-9, "nm"],
    [1e-12, "pm"],
    [1e-15, "fm"],
  ];
  const [size, unit] = units.find(([s]) => metres >= s * 0.9995) ?? units[units.length - 1];
  return `${three.format(metres / size)} ${unit}`;
}

/** A frequency with the unit that suits it: 1,42 GHz. */
export function frequency(hertz: number): string {
  const units = ["Hz", "kHz", "MHz", "GHz", "THz", "PHz", "EHz", "ZHz"];
  const k = Math.max(0, Math.min(units.length - 1, Math.floor(Math.log10(hertz) / 3)));
  return `${three.format(hertz / 10 ** (3 * k))} ${units[k]}`;
}

const SUPER = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** A number; past a million, written as 1,7 · 10¹⁶. */
export function big(n: number): string {
  if (Math.abs(n) < 1e6) return three.format(n);
  const exp = Math.floor(Math.log10(Math.abs(n)));
  const power = String(exp)
    .split("")
    .map((d) => SUPER[Number(d)])
    .join("");
  return `${three.format(n / 10 ** exp)} · 10${power}`;
}

export { three as sig3 };
