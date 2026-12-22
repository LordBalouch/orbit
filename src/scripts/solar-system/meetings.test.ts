/* Planet meetings and parades against the almanacs. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import { elongation, meetings, parades } from "./meetings.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const at =
  (name: string) =>
  (jd: number): Vector =>
    planetPosition(planets.find((x) => x.name === name)!.elements, jd);
const day = (iso: string) => jdOf(Date.parse(`${iso}T00:00:00Z`));
const earth = at("Earth");
const BRIGHT = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
const list = BRIGHT.map(at);

const near = (jd: number, iso: string, days = 1.5) =>
  expect(Math.abs(jd - day(iso))).toBeLessThan(days);

test("a planet east of the Sun is in the evening sky", () => {
  expect(elongation([0, -1, 0], [1, 0, 0])).toBeCloseTo(45, 6);
  expect(elongation([0, 1, 0], [1, 0, 0])).toBeCloseTo(-45, 6);
});

test("the meetings of 2023-2025 in the almanacs", () => {
  const all = meetings(list, earth, day("2023-01-01"), day("2026-01-01"));
  const find = (a: string, b: string, iso: string) =>
    all.find((m) => BRIGHT[m.a] === a && BRIGHT[m.b] === b && Math.abs(m.jd - day(iso)) < 3)!;
  // Venus and Saturn on 22 January 2023, 0.4 degrees apart in the evening.
  const vs = find("Venus", "Saturn", "2023-01-22");
  near(vs.jd, "2023-01-22");
  expect(vs.sep).toBeLessThan(0.5);
  expect(vs.elong).toBeGreaterThan(0);
  // Venus and Jupiter on 1-2 March 2023, half a degree.
  expect(find("Venus", "Jupiter", "2023-03-02").sep).toBeCloseTo(0.5, 1);
  // Mars and Jupiter on 14 August 2024, a third of a degree before dawn.
  const mj = find("Mars", "Jupiter", "2024-08-14");
  expect(mj.sep).toBeCloseTo(0.3, 1);
  expect(mj.elong).toBeLessThan(0);
  // Venus and Jupiter on 12 August 2025, under a degree in the morning.
  expect(find("Venus", "Jupiter", "2025-08-12").sep).toBeLessThan(1);
});

test("the parade of January-February 2025 in the evening sky", () => {
  const p = parades(list, earth, day("2025-01-01"), day("2025-03-01"));
  const first = p.find((x) => x.evening)!;
  expect(first.start).toBeLessThan(day("2025-01-20"));
  expect(first.members.map((i) => BRIGHT[i])).toEqual(["Venus", "Mars", "Jupiter", "Saturn"]);
});

test("meetings in the Sun's glare are left out", () => {
  for (const m of meetings(list, earth, day("2023-01-01"), day("2030-01-01"), 3, 10))
    expect(Math.abs(m.elong)).toBeGreaterThan(9);
});
