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

/** Round to a number of decimals, as the files store it. */
export const round = (value: number, decimals: number): number => {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
};
