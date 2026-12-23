import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { gasRatio, isDead, redDeadHtml } from "./red-dead.ts";

describe("Red and dead", () => {
  it("measures gas per star", () => {
    expect(gasRatio(9, 1e10)).toBeCloseTo(-1, 5);
    expect(gasRatio(null, 1e10)).toBeNull();
  });

  it("calls ellipticals and gasless galaxies dead", () => {
    expect(isDead(-3, null)).toBe(true);
    expect(isDead(5, -3)).toBe(true);
    expect(isDead(5, -0.5)).toBe(false);
    expect(isDead(null, null)).toBe(false);
  });

  it("writes the box and lands under facts", () => {
    const html = redDeadHtml(
      [
        { stars: 8, ratio: -4, dead: true },
        { stars: 9, ratio: 0, dead: false },
      ],
      false,
    );
    expect(html).toContain('data-act="red-dead"');
    expect(html).toContain("<circle");
    expect(galaxyGroupOf("Rød og død")).toBe("facts");
  });
});
