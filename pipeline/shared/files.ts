/* Writing the built files: compact JSON, and a summary of sizes. */

import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";

export function writeJson(path: string, data: unknown): void {
  writeFileSync(path, JSON.stringify(data));
}

export function ensureDir(path: string): void {
  mkdirSync(path, { recursive: true });
}

/** "name 12 kB, …" for every file in a folder. */
export function sizesIn(dir: string): string {
  return readdirSync(dir)
    .sort()
    .map((name) => `${name} ${Math.round(statSync(`${dir}${name}`).size / 1000)} kB`)
    .join(", ");
}

/** Round to a number of decimals, as the files store it, and as Python does: from the exact
    value of the double (139.135 is a little below, so it gives 139.13), and a true tie goes to
    the even digit. */
export const round = (value: number, decimals: number): number => {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e21) return value;
  // Up to 100 decimals is the exact value of any double that is not tiny (allowed since ES2018).
  // oxlint-disable-next-line number-arg-out-of-range
  const [whole, fraction] = Math.abs(value).toFixed(100).split(".");
  const kept = BigInt(whole + fraction.slice(0, decimals));
  const rest = fraction.slice(decimals);
  const up =
    rest[0] > "5" || (rest[0] === "5" && (/[1-9]/.test(rest.slice(1)) || kept % 2n === 1n));
  const digits = (up ? kept + 1n : kept).toString().padStart(decimals + 1, "0");
  const rounded = Number(
    decimals ? `${digits.slice(0, -decimals)}.${digits.slice(-decimals)}` : digits,
  );
  return value < 0 ? -rounded : rounded;
};
