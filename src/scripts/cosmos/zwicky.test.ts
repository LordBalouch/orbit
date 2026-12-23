import { expect, test } from "vitest";
import { escapeSpeed, fliers, weigh, zwickyMass, zwickySlider } from "./zwicky.ts";

// A cluster 100 Mpc out along x, with galaxies around it at known speeds, and one far off.
const C = 299792.458;
const z = 0.02;
function survey() {
  const speeds = [-1500, -1000, -500, -200, 0, 200, 500, 1000, 1500];
  const x: number[] = [];
  const y: number[] = [];
  const zz: number[] = [];
  const cz: number[] = [];
  const magnitudeK: (number | null)[] = [];
  speeds.forEach((v, k) => {
    x.push(100);
    y.push(((k - 4) * 0.2 * 100) / 100);
    zz.push(0.1);
    cz.push(z * C + v * (1 + z));
    magnitudeK.push(10);
  });
  // Too far across the sky, and too far behind.
  x.push(100, 100);
  y.push(5, 0);
  zz.push(0, 0);
  cz.push(z * C, z * C + 3100);
  magnitudeK.push(10, null);
  return { x, y, z: zz, cz, magnitudeK };
}

test("the galaxies near the cluster are found and their spread measured", () => {
  const w = weigh(survey(), [100, 0, 0], z);
  expect(w.members.length).toBe(9);
  const v = [-1500, -1000, -500, -200, 0, 200, 500, 1000, 1500];
  const sd = Math.sqrt(v.reduce((a, b) => a + b * b, 0) / 8);
  expect(w.sigma).toBeCloseTo(sd, 0);
  expect(w.mass).toBeGreaterThan(w.stars);
});

test("a galaxy far in front or behind is clipped away", () => {
  const s = survey();
  for (let k = 0; k < 20; k++) {
    s.x.push(100);
    s.y.push(0.01 * k);
    s.z.push(0);
    s.cz.push(z * C + (k % 2 ? 30 : -30));
    s.magnitudeK.push(12);
  }
  s.x.push(100);
  s.y.push(0.3);
  s.z.push(0);
  s.cz.push(z * C + 2800);
  s.magnitudeK.push(12);
  const w = weigh(s, [100, 0, 0], z);
  expect(w.members.some((g) => g.dv > 2500)).toBe(false);
});

test("escape speed: the Sun at one AU is about 42 km/s", () => {
  expect(escapeSpeed(1, 4.848e-12)).toBeCloseTo(42.1, 0);
});

test("with the stars alone they fly off, with enough mass they stay", () => {
  const w = weigh(survey(), [100, 0, 0], z);
  expect(fliers(w, 1e9).filter(Boolean).length).toBeGreaterThan(5);
  expect(fliers(w, w.mass * 100).some(Boolean)).toBe(false);
});

test("the slider runs from the stars to a thousand times them", () => {
  const w = weigh(survey(), [100, 0, 0], z);
  expect(zwickyMass(w, 0)).toBeCloseTo(w.stars);
  expect(zwickyMass(w, 1000) / w.stars).toBeCloseTo(1000);
  expect(zwickySlider(w, w.stars * 31.6)).toBeCloseTo(500, -1);
});
