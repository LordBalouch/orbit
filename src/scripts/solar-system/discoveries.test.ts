/* The finds: every body on the page has a year, and the play-back shows the right ones. */

import { readFileSync } from "node:fs";

import { FINDS, findsHtml, known, timelineSvg } from "./discoveries.ts";

const read = (f: string) =>
  JSON.parse(
    readFileSync(new URL(`../../../public/data/solar-system/${f}`, import.meta.url), "utf8"),
  ) as { name: string }[];

test("every planet and moon on the page has a year", () => {
  const names = new Set(FINDS.map((f) => f.name));
  for (const b of [...read("planets.json"), ...read("moons.json")])
    expect(names.has(b.name)).toBe(true);
});

test("the finds are in order of year", () => {
  for (let k = 1; k < FINDS.length; k++)
    expect(FINDS[k].year).toBeGreaterThanOrEqual(FINDS[k - 1].year);
});

test("what was known in a given year", () => {
  expect(known("Jupiter", 1600)).toBe(true);
  expect(known("Io", 1600)).toBe(false);
  expect(known("Io", 1610)).toBe(true);
  expect(known("Uranus", 1780)).toBe(false);
  expect(known("Neptune", 1846)).toBe(true);
  expect(known("Pluto", 1929)).toBe(false);
  // Bodies not in the list are always shown.
  expect(known("Sun", 1600)).toBe(true);
});

const lit = (y: number) => (timelineSvg(y).match(/class="on"/g) ?? []).length;

test("the timeline lights the finds made by the year", () => {
  expect(lit(1600)).toBe(0);
  expect(lit(1610)).toBe(4);
  expect(lit(2026)).toBe(FINDS.filter((f) => f.year).length);
  expect(findsHtml(1850.4, (n) => n)).toContain("1850");
});
