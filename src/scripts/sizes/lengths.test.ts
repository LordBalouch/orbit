import { LADDER, rungAt } from "./lengths.ts";

test("the ladder runs without gaps from the Planck length past the universe", () => {
  for (let i = 1; i < LADDER.length; i++) expect(LADDER[i][0]).toBe(LADDER[i - 1][1]);
  expect(LADDER[0][0]).toBeLessThan(1.6e-35);
  expect(LADDER[LADDER.length - 1][1]).toBeGreaterThan(8.8e26);
});

test("each size gets the method that measures it", () => {
  expect(LADDER[rungAt(1.75)][2]).toBe("Linjal, målebånd og satellitter");
  expect(LADDER[rungAt(1e18)][2]).toBe("Parallakse");
  expect(LADDER[rungAt(1e-7)][2]).toBe("Elektronmikroskop og røntgen");
  expect(LADDER[rungAt(1e30)][2]).toBe("Rødforskyvning");
});
