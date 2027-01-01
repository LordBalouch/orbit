import { describe, expect, it } from "vitest";
import { EVENT_HORIZON, FAR_THINGS, HUBBLE_SPHERE, SEEN, speedNow } from "./horizons.ts";

describe("the horizons", () => {
  it("puts the three limits where the Planck model has them", () => {
    expect(HUBBLE_SPHERE).toBeGreaterThan(14);
    expect(HUBBLE_SPHERE).toBeLessThan(15);
    expect(EVENT_HORIZON).toBeGreaterThan(16);
    expect(EVENT_HORIZON).toBeLessThan(17.5);
    expect(SEEN).toBeGreaterThan(44);
    expect(SEEN).toBeLessThan(47);
  });

  it("has a galaxy at z = 1.6 moving away faster than light, yet still in reach, and GN-z11 out of it", () => {
    const z16 = FAR_THINGS.find((f) => f.key === "z16");
    expect(speedNow(z16?.gly ?? 0)).toBeGreaterThan(1);
    expect(z16?.gly ?? 0).toBeLessThan(EVENT_HORIZON);
    const gnz11 = FAR_THINGS.find((f) => f.key === "gnz11");
    expect(gnz11?.gly ?? 0).toBeGreaterThan(EVENT_HORIZON);
  });
});
