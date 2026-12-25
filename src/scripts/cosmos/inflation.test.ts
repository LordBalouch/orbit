import { describe, expect, it } from "vitest";
import {
  HORIZON_DEGREES,
  HORIZON_THEN,
  inflationOut,
  patchDegrees,
  patchesAfter,
  patchesWithout,
} from "./inflation.ts";

describe("inflation and the horizon problem", () => {
  it("puts the horizon at the background radiation near 280 Mpc, a degree or so", () => {
    expect(HORIZON_THEN).toBeGreaterThan(260);
    expect(HORIZON_THEN).toBeLessThan(300);
    expect(HORIZON_DEGREES).toBeGreaterThan(1);
    expect(HORIZON_DEGREES).toBeLessThan(1.4);
    expect(patchesWithout).toBeGreaterThan(20000);
  });
  it("covers the sky with one patch at 60 e-folds", () => {
    expect(patchDegrees(60)).toBeCloseTo(360, 6);
    expect(patchesAfter(60)).toBe(1);
    expect(inflationOut(60)).toContain("ingen");
  });
});
