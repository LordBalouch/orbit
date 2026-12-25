import { describe, expect, it } from "vitest";
import { powerOf, powerSpinOf, sgrLimit } from "./power.ts";

describe("the power plant", () => {
  it("gives off 6 to 32 per cent and days of Norway's electricity", () => {
    const still = powerOf(0);
    expect(still.share).toBeCloseTo(0.057, 3);
    expect(still.days).toBeGreaterThan(3);
    expect(still.days).toBeLessThan(4.5);
    expect(powerOf(powerSpinOf(1000)).share).toBeCloseTo(0.32, 2);
  });

  it("puts Sagittarius A* far below its Eddington limit", () => {
    const sgr = sgrLimit();
    expect(sgr.suns).toBeGreaterThan(1e11);
    expect(sgr.suns).toBeLessThan(2e11);
    expect(sgr.share).toBeLessThan(1e-8);
  });
});
