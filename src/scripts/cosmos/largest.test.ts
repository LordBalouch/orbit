import { describe, expect, it } from "vitest";
import { GIANTS, SMOOTH, largestOut } from "./largest.ts";

describe("the largest things we know of", () => {
  it("runs from small to large", () => {
    for (let i = 1; i < GIANTS.length; i++)
      expect(GIANTS[i].size).toBeGreaterThanOrEqual(GIANTS[i - 1].size);
  });

  it("marks which are past the limit", () => {
    expect(GIANTS.filter((g) => g.size > SMOOTH).length).toBe(6);
    expect(largestOut(GIANTS.length - 1)).toMatch(/8,33 ganger|8\.33 times/);
  });
});
