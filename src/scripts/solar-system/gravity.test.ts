import { escapeSpeed, gravity, jumpHeight, lagrangePoints, massRatio } from "./gravity.ts";

test("gravity at the surface matches the usual values", () => {
  expect(gravity("Earth")).toBeCloseTo(9.8, 1);
  expect(gravity("Moon")).toBeCloseTo(1.62, 2);
  expect(gravity("Mars")).toBeCloseTo(3.71, 2);
  expect(gravity("Jupiter")).toBeCloseTo(24.79, 1);
  expect(gravity("Sun")).toBeCloseTo(274, 0);
  expect(gravity("Vulcan")).toBeNull();
});

test("escape speed and a jump", () => {
  expect(escapeSpeed("Earth")).toBeCloseTo(11.18, 1);
  expect(escapeSpeed("Moon")).toBeCloseTo(2.38, 2);
  // Half a metre at home is about three metres on the Moon.
  expect(jumpHeight("Earth")).toBeCloseTo(0.5, 2);
  expect(jumpHeight("Moon")).toBeCloseTo(3.02, 1);
  // On Deimos gravity weakens on the way up: far more than g·h would say, but you come back.
  expect(jumpHeight("Deimos")).toBeGreaterThan(2000);
  expect(jumpHeight("Deimos", 0.006)).toBe(Infinity);
});

test("the Lagrange points of the Earth", () => {
  const mu = massRatio("Earth");
  expect(mu).toBeCloseTo(3.04e-6, 8);
  const [l1, l2, l3, l4, l5] = lagrangePoints([1, 0, 0], [0, 1, 0], mu);
  // L1 and L2 are 1.5 million km (0.01 AU) either side, on the line to the Sun.
  expect(l1[0]).toBeCloseTo(0.99, 3);
  expect(l2[0]).toBeCloseTo(1.01, 3);
  expect(l3[0]).toBeCloseTo(-1, 5);
  // L4 leads by 60° in the direction of motion, L5 trails.
  expect(l4[0]).toBeCloseTo(0.5, 9);
  expect(l4[1]).toBeCloseTo(Math.sqrt(3) / 2, 9);
  expect(l5[1]).toBeCloseTo(-Math.sqrt(3) / 2, 9);
});
