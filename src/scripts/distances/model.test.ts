import { expect, test } from "vitest";
import { AU_KM, LIGHT_YEAR_KM } from "./ladder.ts";
import { EVERYDAY, SUN_SIZES, modelMetres, nearest } from "./model.ts";

test("with the Sun as a football the Earth is 24 metres away and Proxima past New York", () => {
  const football = SUN_SIZES[0].sunM;
  expect(modelMetres(AU_KM, football)).toBeCloseTo(23.6, 0);
  expect(modelMetres(4.25 * LIGHT_YEAR_KM, football) / 1e6).toBeCloseTo(6.3, 0);
});

test("with the Sun as an atom Andromeda is a walk away and the Coma Cluster as far as Bergen", () => {
  const atom = SUN_SIZES[SUN_SIZES.length - 1].sunM;
  expect(modelMetres(2.5e6 * LIGHT_YEAR_KM, atom)).toBeCloseTo(1700, -2);
  expect(nearest(modelMetres(3.3e8 * LIGHT_YEAR_KM, atom)).name[0]).toBe("Oslo–Bergen i luftlinje");
});

test("the everyday distances grow, and the nearest one is within a factor of the gaps", () => {
  const sizes = EVERYDAY.map((e) => e[0]);
  expect([...sizes].sort((a, b) => a - b)).toEqual(sizes);
  expect(nearest(400).name[0]).toBe("en kilometer");
  expect(nearest(310e3).times).toBeCloseTo(1.02, 2);
});
