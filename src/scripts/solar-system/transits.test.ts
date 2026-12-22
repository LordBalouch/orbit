/* Transits of Mercury and Venus against the almanacs (NASA's Five Millennium catalogue). */

import { readFileSync } from "node:fs";

import type { Planet } from "./data.ts";
import { type Vector, jdOf, planetPosition } from "./kepler.ts";
import { transitHtml, transits } from "./transits.ts";

const planets = JSON.parse(
  readFileSync(new URL("../../../public/data/solar-system/planets.json", import.meta.url), "utf8"),
) as Planet[];
const at =
  (name: string) =>
  (jd: number): Vector =>
    planetPosition(planets.find((x) => x.name === name)!.elements, jd);
const time = (iso: string) => jdOf(Date.parse(`${iso}Z`));
const earth = at("Earth");
const minutes = (jd: number, iso: string) => Math.abs(jd - time(iso)) * 1440;

test("Mercury's transits of 2016, 2019 and 2032 to within ten minutes", () => {
  const list = transits(at("Mercury"), earth, time("2015-01-01T00:00"), time("2040-01-01T00:00"));
  expect(list.length).toBe(4);
  expect(minutes(list[0].middle, "2016-05-09T14:57")).toBeLessThan(10);
  expect(minutes(list[1].middle, "2019-11-11T15:20")).toBeLessThan(10);
  expect(minutes(list[2].middle, "2032-11-13T08:54")).toBeLessThan(10);
  expect(minutes(list[3].middle, "2039-11-07T08:46")).toBeLessThan(10);
  // 2019 went almost through the middle of the Sun, 5.5 hours long.
  expect(list[1].least).toBeLessThan(0.15);
  expect((list[1].end - list[1].start) * 24).toBeCloseTo(5.5, 0);
});

test("Venus in 2012, and not again until December 2117", () => {
  const list = transits(at("Venus"), earth, time("2010-01-01T00:00"), time("2120-01-01T00:00"));
  expect(list.length).toBe(2);
  expect(minutes(list[0].middle, "2012-06-06T01:29")).toBeLessThan(10);
  expect(minutes(list[1].middle, "2117-12-11T02:48")).toBeLessThan(10);
  expect(transitHtml("Venus", list[1], "2012")).toContain("2117");
});
