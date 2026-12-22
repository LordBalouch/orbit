/* The backward spells against the dates in the almanacs. */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import { loopSvg, loops, retroHtml, sightLines, skyPath, skyPlace } from "./retrograde.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const at =
  (name: string) =>
  (jd: number): Vector =>
    planetPosition(planets.find((x) => x.name === name)!.elements, jd);
const day = (iso: string) => jdOf(Date.parse(`${iso}T00:00:00Z`));
const earth = at("Earth");

test("the sky place of a point straight out along x and up", () => {
  expect(skyPlace([2, 0, 0], [1, 0, 0])).toEqual([0, 0]);
  const [lon, lat] = skyPlace([0, 1, 1], [0, 0, 0]);
  expect(lon).toBeCloseTo(90, 6);
  expect(lat).toBeCloseTo(45, 6);
});

test("Mars walks backwards from January to April 2027", () => {
  const [loop] = loops(at("Mars"), earth, day("2026-12-22"), day("2028-06-01"));
  // Stationary on 10 January and 1 April 2027, closest on 20 February.
  expect(Math.abs(loop.start - day("2027-01-10"))).toBeLessThan(2.5);
  expect(Math.abs(loop.end - day("2027-04-01"))).toBeLessThan(2.5);
  expect(Math.abs(loop.middle - day("2027-02-20"))).toBeLessThan(2.5);
  expect(loop.closest).toBeCloseTo(0.678, 2);
});

test("a spell under way is found from inside it", () => {
  const [loop] = loops(at("Mars"), earth, day("2027-02-01"), day("2027-12-01"));
  expect(loop.start).toBeLessThan(day("2027-02-01"));
});

test("Jupiter's and Venus's next spells", () => {
  // Jupiter stationary 13 December 2026, direct 12 April 2027.
  const [j] = loops(at("Jupiter"), earth, day("2026-12-22"), day("2028-06-01"));
  expect(Math.abs(j.start - day("2026-12-13"))).toBeLessThan(3);
  expect(Math.abs(j.end - day("2027-04-12"))).toBeLessThan(3);
  // Venus: inferior conjunction 2026-10-24, inside its spell from 3 Oct to 14 Nov.
  const [v] = loops(at("Venus"), earth, day("2026-09-01"), day("2027-12-01"));
  expect(Math.abs(v.middle - day("2026-10-24"))).toBeLessThan(2);
});

test("the path, the lines and the picture", () => {
  const [loop] = loops(at("Mars"), earth, day("2026-12-22"), day("2028-06-01"));
  const path = skyPath(at("Mars"), earth, loop, 40);
  expect(path.length).toBe(Math.floor(loop.end - loop.start) + 81);
  const s = sightLines(at("Mars"), earth, loop, 40, 7);
  expect(s.pairs.length).toBe(s.ends.length * 2);
  const svg = loopSvg(path, loop);
  expect(svg).toContain('class="back"');
  const html = retroHtml("Mars", loop, path, false, day("2026-12-22"));
  expect(html).toContain('data-act="retro"');
  expect(retroHtml("Mars", loop, path, false, loop.start + 1)).toContain("Akkurat nå");
});
