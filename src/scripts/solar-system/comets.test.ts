/* The comets: at perihelion they are q from the Sun whatever the orbit, an ellipse comes back
   after its period, and the brightness follows JPL's formula. */

import { brightest, cometAt, cometPath, cometsHtml, howToSee, magnitude } from "./comets.ts";

const base = {
  name: "C/2099 A1 (Test)",
  pdes: "C/2099 A1",
  i: 30,
  node: 40,
  peri: 50,
  tp: 2461400,
  M1: 6,
  K1: 10,
};
const len = (p: readonly number[]) => Math.hypot(p[0], p[1], p[2]);

test("at perihelion the comet is q from the Sun, for every kind of orbit", () => {
  for (const e of [0.5, 0.99, 1, 1.0000001, 1.3]) {
    const c = { ...base, q: 0.8, e };
    expect(len(cometAt(c, c.tp))).toBeCloseTo(0.8, 9);
    // And farther away both before and after.
    expect(len(cometAt(c, c.tp - 30))).toBeGreaterThan(0.8);
    expect(len(cometAt(c, c.tp + 30))).toBeGreaterThan(0.8);
  }
});

test("an ellipse comes back after its period", () => {
  const c = { ...base, q: 1, e: 0.5 };
  const P = ((2 * Math.PI) / 0.01720209895) * (1 / 0.5) ** 1.5;
  const a = cometAt(c, c.tp + 100);
  const b = cometAt(c, c.tp + 100 + P);
  expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1e-4);
});

test("the parabola and a nearly parabolic hyperbola agree", () => {
  const p = cometAt({ ...base, q: 0.8, e: 1 }, base.tp + 60);
  const h = cometAt({ ...base, q: 0.8, e: 1.0002 }, base.tp + 60);
  expect(Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2])).toBeLessThan(1e-3);
});

test("brightness", () => {
  const c = { ...base, q: 1, e: 0.5 };
  // At perihelion r = 1; seen from 2 AU away: m = M1 + 5 log 2.
  const p = cometAt(c, c.tp);
  const earth: [number, number, number] = [p[0] * 3, p[1] * 3, p[2] * 3];
  expect(magnitude(c, c.tp, earth)).toBeCloseTo(6 + 5 * Math.log10(2), 9);
  expect(brightest([c, { ...c, M1: 20 }], c.tp, earth)).toEqual([[0, magnitude(c, c.tp, earth)]]);
  expect(howToSee(4)).toBe("med blotte øyet");
  expect(howToSee(9)).toBe("med et lite teleskop");
  expect(cometPath(c).length).toBe(240 * 3);
  const html = cometsHtml({ fetched: "2026-12-22T06:00Z", comets: [c] }, c.tp, earth, -1);
  expect(html).toContain('data-act="comet"');
  expect(cometsHtml(null, c.tp, earth, -1)).toBe("");
});
