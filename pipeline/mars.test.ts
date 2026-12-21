import { despike, metres, route, weather } from "./mars.ts";

const sol = (n: number, date: string, min = "-70", pressure = "777") => ({
  terrestrial_date: date,
  sol: String(n),
  ls: "341",
  min_temp: min,
  max_temp: "-5",
  pressure,
  atmo_opacity: "Sunny",
  sunrise: "06:46",
  sunset: "18:51",
});

test("the weather: in time order, the newest in full, gaps as null", () => {
  const w = weather({
    soles: [sol(4995, "2026-08-25"), sol(4994, "2026-08-24", "--", "--"), sol(3000, "2021-01-01")],
  });
  expect(w.latest.sol).toBe(4995);
  expect(w.latest.date).toBe("2026-08-25");
  expect(w.latest.sky).toBe("Sunny");
  // Sol 3000 is more than a Mars year before the newest, so it is left out.
  expect(w.sols).toEqual([
    [4994, 341, null, -5, null],
    [4995, 341, -70, -5, 777],
  ]);
});

test("a route is thinned to a point every 80 m and keeps its end", () => {
  // One degree of longitude at the equator of Mars is about 59 km.
  expect(metres([0, 0], [1, 0])).toBeCloseTo(59157, -1);
  const line = Array.from({ length: 101 }, (_, k) => [137 + k * 1e-5, -4.6, -4500 + k]);
  const r = route({
    features: [
      { properties: { length: 300, sol: 10 }, geometry: { type: "LineString", coordinates: line } },
    ],
  });
  expect(r.km).toBe(0.3);
  expect(r.sol).toBe(10);
  // 100 steps of 0.59 m: the start, then every 80 m, then the end.
  expect(r.points[0]).toEqual([137, -4.6, -4500]);
  expect(r.points[r.points.length - 1]).toEqual([137.001, -4.6, -4400]);
  expect(r.points.length).toBeLessThan(5);
});

test("a reading far from its neighbours is taken out", () => {
  expect(despike([-70, -71, -69, -100, -70, -72, -71])).toEqual([
    -70,
    -71,
    -69,
    null,
    -70,
    -72,
    -71,
  ]);
  expect(despike([-70, null, -69])).toEqual([-70, null, -69]);
});
