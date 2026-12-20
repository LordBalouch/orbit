import { readFileSync } from "node:fs";

import { distanceKm, moonLit, nextShowers, pathOf, places, whenLongitude } from "./eclipses.ts";
import type { EclipseData } from "./eclipses.ts";

const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../public/data/${name}`, import.meta.url), "utf8"));
const planets = read("solar-system/planets.json") as { name: string; elements: number[] }[];
const earth = planets.find((p) => p.name === "Earth")!;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

describe("meteor showers", () => {
  it("peak on their usual dates", () => {
    const from = Date.UTC(2027, 0, 1);
    expect(["2027-08-12", "2027-08-13"]).toContain(day(whenLongitude(earth, 140.0, from)));
    expect(["2027-12-14", "2027-12-15"]).toContain(day(whenLongitude(earth, 262.2, from)));
  });

  it("know the new moon", () => {
    expect(moonLit(earth, Date.UTC(2027, 4, 6, 12))).toBeLessThan(0.05);
    expect(moonLit(earth, Date.UTC(2027, 4, 20, 12))).toBeGreaterThan(0.95);
  });

  it("come in order from the day asked", () => {
    const from = Date.UTC(2027, 6, 1);
    const next = nextShowers(earth, from, 3);
    expect(next.map((s) => s.key)).toEqual(["SDA", "PER", "DRA"]);
    expect(next[0].peak).toBeGreaterThan(from - 86400e3);
  });
});

describe("eclipses", () => {
  const data = read("earth/eclipses.json") as EclipseData;

  it("put the path rows on the day of the eclipse", () => {
    const e = data.solar.find((x) => x.date === "2027 Aug 02")!;
    const path = pathOf(e);
    const t = Date.parse(e.time);
    expect(path.length).toBeGreaterThan(10);
    expect(Math.abs(path[0].ms - t)).toBeLessThan(4 * 3600e3);
    expect(Math.abs(path[path.length - 1].ms - t)).toBeLessThan(4 * 3600e3);
  });

  it("measure the distance from Oslo to Bergen", () => {
    expect(distanceKm([10.75, 59.91], [5.32, 60.39])).toBeCloseTo(305, -1);
  });

  it("name NASA's regions in Norwegian", () => {
    expect(places("w & s Africa, Europe")).toBe("vest- og sør-Afrika, Europa");
  });
});
