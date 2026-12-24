import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  habitableHtml,
  habitableOut,
  ironAt,
  lifeChance,
  metalChance,
  quietChance,
} from "./habitable.ts";

describe("the galactic habitable zone", () => {
  it("has solar iron at the Sun and more inwards", () => {
    expect(ironAt(8.2)).toBeCloseTo(0, 9);
    expect(ironAt(2)).toBeGreaterThan(0.3);
  });

  it("is too violent near the centre and too poor far out", () => {
    expect(quietChance(1)).toBeLessThan(0.05);
    expect(metalChance(19)).toBeLessThan(0.1);
  });

  it("peaks in a ring between 7 and 10 kpc", () => {
    let best = 0;
    for (let r = 0.5; r <= 20; r += 0.1) if (lifeChance(r) > lifeChance(best)) best = r;
    expect(best).toBeGreaterThan(7);
    expect(best).toBeLessThan(10);
  });

  it("sits under Try it yourself", () => {
    expect(habitableOut(8.2)).toContain("[Fe/H]");
    expect(habitableHtml(8.2)).toContain("data-habitable");
    expect(galaxyGroupOf("Galaksens beboelige sone")).toBe("try");
  });
});
