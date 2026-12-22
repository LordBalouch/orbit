/* Kepler's laws on the page's own numbers. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { lawsHtml, onePeriod, periodOf, spokes, timeFarOut } from "./laws.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];

test("the third law holds on the planets' numbers", () => {
  for (const p of planets) {
    const years = periodOf(p.elements[9]);
    expect(years ** 2 / p.elements[0] ** 3).toBeCloseTo(1, 2);
  }
  expect(periodOf(planets.find((p) => p.name === "Earth")!.elements[9])).toBeCloseTo(1, 3);
});

test("a long comet spends most of its time far out", () => {
  expect(timeFarOut(0)).toBe(0.5);
  expect(timeFarOut(0.967)).toBeCloseTo(0.808, 3);
});

const at = (jd: number): [number, number, number] => [Math.cos(jd), Math.sin(jd), 0];

test("spokes and the path", () => {
  const s = spokes(at, 0, 2 * Math.PI, 4);
  expect(s.length).toBe(24);
  expect(s[3]).toBeCloseTo(1, 6);
  expect(onePeriod(at, 0, 1, 10).length).toBe(33);
  const html = lawsHtml(
    [{ name: "Jorda", a: 1, years: 1 }],
    { name: "Halley", e: 0.967, years: 75.3, spokes: 24 },
    false,
  );
  expect(html).toContain("1,000");
  expect(html).toContain("81");
});
