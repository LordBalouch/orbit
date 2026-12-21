import { VISITORS, parentIndex, showerNote, speedFar, visitorAt, visitorPath } from "./visitors.ts";

test("the visitors' speed far out matches what is published", () => {
  expect(speedFar(VISITORS[0])).toBeCloseTo(26.3, 0);
  expect(speedFar(VISITORS[1])).toBeCloseTo(32.3, 0);
  expect(speedFar(VISITORS[2])).toBeCloseTo(58, 0);
});

test("at perihelion a visitor is q from the Sun, and far out later", () => {
  for (const v of VISITORS) {
    expect(Math.hypot(...visitorAt(v, v.tp))).toBeCloseTo(v.q, 9);
    expect(Math.hypot(...visitorAt(v, v.tp + 3650))).toBeGreaterThan(20);
  }
  const path = visitorPath(VISITORS[2], 12);
  expect(Math.hypot(path[0], path[1], path[2])).toBeCloseTo(12, 6);
});

test("a shower finds its comet, but a long-period comet does not catch every C/", () => {
  const names = [
    "1P/Halley",
    "109P/Swift-Tuttle",
    "196256 (2003 EH1)",
    "3200 Phaethon",
    "C/2020 F3 (NEOWISE)",
  ];
  expect(parentIndex(names, "109P/Swift–Tuttle")).toBe(1);
  expect(parentIndex(names, "2003 EH1")).toBe(2);
  expect(parentIndex(names, "3200 Phaethon")).toBe(3);
  expect(parentIndex(names, "C/1861 G1 (Thatcher)")).toBe(-1);
});

test("a comet's panel names its shower", () => {
  const earth = {
    elements: [
      1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392,
      -0.01294668, 35999.37244981, 0.32327364, 0,
    ],
  };
  expect(showerNote("1P/Halley", earth, Date.parse("2026-12-21T00:00:00Z"))).toMatch(
    /akvarid|Aquariid|Orionid/,
  );
  expect(showerNote("4 Vesta", earth, Date.now())).toBe("");
});
