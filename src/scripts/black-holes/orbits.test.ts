import { expect, test } from "vitest";
import { orbit, orbitText } from "./orbits.ts";

test("far out, a circle stays a circle and Newton agrees", () => {
  const o = orbit(60, 1);
  expect(o.end).toBeNull();
  expect(o.closest).toBeGreaterThan(59);
});

test("an ellipse near the hole turns, Newton's does not", () => {
  const gr = orbit(40, 0.8);
  const nw = orbit(40, 0.8, true);
  expect(gr.turn).not.toBeNull();
  // Weak field: about 6π/(r(1−e²)) radians a lap; tens of degrees at this distance.
  expect(gr.turn ?? 0).toBeGreaterThan(10);
  expect(Math.abs(nw.turn ?? 0)).toBeLessThan(0.5);
});

test("inside the ISCO a circle falls in, and too slow falls in", () => {
  expect(orbit(5, 1).end).toBe("in");
  expect(orbit(20, 0.3).end).toBe("in");
  expect(orbit(20, 1.5).end).toBe("out");
  expect(orbitText(5, 1)).toContain("innerste stabile");
});
