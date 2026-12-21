import type { Cme } from "./data.ts";
import { cmeDirection, cmeDistance, windPitch } from "./space-weather.ts";

const cme = (over: Partial<Cme> = {}): Cme => ({
  start: "2026-12-21T00:00:00Z",
  speed: 1000,
  half: 30,
  lat: 0,
  lon: 0,
  source: null,
  earth: null,
  glancing: false,
  impacts: [],
  ...over,
});

test("an ejection's distance grows with its speed and is gone far out", () => {
  const c = cme();
  const t0 = Date.parse(c.start);
  expect(cmeDistance(c, t0 - 1000)).toBeNull();
  // 1000 km/s for 149 597.87 s is one AU.
  const au = 149597.8707 * 1000;
  expect(cmeDistance(c, t0 + au)).toBeCloseTo(1, 6);
  expect(cmeDistance(c, t0 + 9 * au)).toBeNull();
});

test("an ejection's direction counts from the Earth, west positive", () => {
  const [x, y, z] = cmeDirection(cme({ lon: 90 }), 0);
  expect([x, y, z].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0, 1, 0]);
  expect(cmeDirection(cme({ lat: 90 }), 1)[2]).toBeCloseTo(1, 9);
});

test("the spiral: slower wind winds tighter", () => {
  // 400 km/s: about 0.93 AU while the Sun turns one radian.
  expect(windPitch(400)).toBeCloseTo(0.933, 3);
  expect(windPitch(300)).toBeLessThan(windPitch(600));
});
