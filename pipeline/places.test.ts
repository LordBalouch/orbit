import { existsSync, readFileSync } from "node:fs";
import { OUT } from "./earth.ts";
import { type City, type Country, cities, countries, ring } from "./places.ts";

/** Even-odd over all rings, as the page does it. */
function inside(rings: readonly number[][], lon: number, lat: number): boolean {
  let hit = false;
  for (const r of rings)
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
      const [xi, yi, xj, yj] = [r[i], r[i + 1], r[j], r[j + 1]];
      if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) hit = !hit;
    }
  return hit;
}

const city = (name: string, population: number) => ({
  properties: { NAME: name, POP_MAX: population, TIMEZONE: "Europe/Oslo", ISO_A2: "NO" },
  geometry: { type: "Point", coordinates: [10, 60] },
});

test("a ring is thinned and closed", () => {
  const r = ring(
    [
      [0, 0],
      [0.01, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    0.05,
  );
  expect(r.slice(0, 2)).toEqual(r.slice(-2));
  expect(r.slice(2, 4)).toEqual([1, 0]); // the point 0.01 from the first is gone
});

test("countries take the code that is set", () => {
  const f = {
    properties: { ISO_A2: "-99", ISO_A2_EH: "NO", NAME: "Norway", NAME_EN: "Norway" },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [5, 58],
          [31, 58],
          [31, 71],
          [5, 71],
          [5, 58],
        ],
      ],
    },
  };
  const [c] = countries([f]);
  expect([c.iso, c.box]).toEqual(["NO", [5, 58, 31, 71]]);
});

test("cities are biggest first", () => {
  expect(cities([city("Bergen", 2), city("Oslo", 9)]).map((c) => c[0])).toEqual(["Oslo", "Bergen"]);
});

describe.runIf(existsSync(`${OUT}places.json`))("the built places", () => {
  const data = JSON.parse(readFileSync(`${OUT}places.json`, "utf8")) as {
    countries: Country[];
    cities: City[];
  };

  test("Oslo is in Norway, and Stockholm is not", () => {
    const norway = data.countries.find((c) => c.iso === "NO")!;
    expect(inside(norway.rings, 10.75, 59.91)).toBe(true);
    expect(inside(norway.rings, 18.07, 59.33)).toBe(false);
    const oslo = data.cities.find((c) => c[0] === "Oslo")!;
    expect([oslo[4], oslo[6]]).toEqual(["Europe/Oslo", 1]);
    expect(data.countries.length).toBeGreaterThan(200);
    expect(data.cities.length).toBeGreaterThan(1000);
  });
});
