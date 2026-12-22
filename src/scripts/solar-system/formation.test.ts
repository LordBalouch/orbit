/* How the solar system formed: the steps and the sketches. */

import { STEPS, formationHtml, spiral } from "./formation.ts";

test("the spiral runs from the outer radius to the inner", () => {
  const s = spiral(80, 0.5, 3);
  expect(Math.hypot(s[0], s[1])).toBeCloseTo(80, 6);
  const n = s.length - 3;
  expect(Math.hypot(s[n], s[n + 1])).toBeCloseTo(0.5, 6);
});

test("six steps, each with a mark and something to draw or a place to look", () => {
  expect(STEPS.length).toBe(6);
  for (const s of STEPS) expect(s.draw().length > 0 || s.view === 0).toBe(true);
  expect(formationHtml(3)).toContain("Uavklart");
  expect(formationHtml(-1)).toContain("Seks steg");
});
