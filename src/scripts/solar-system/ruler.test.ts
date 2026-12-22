import { describe, expect, it } from "vitest";
import { duration, orbitSpan, rulerOut } from "./ruler.ts";

describe("duration", () => {
  it("picks a fitting unit", () => {
    expect(duration(499)).toBe("8,3 min");
    expect(duration(3 * 3600)).toBe("3 timer");
    expect(duration(40 * 86400)).toBe("40 dager");
    expect(duration(3000 * 365.25 * 86400)).toContain("år");
  });
});

describe("orbitSpan", () => {
  it("gives the Earth's distance from the Sun as its near and far point", () => {
    const [near, far] = orbitSpan({ a: 0, e: 0 }, { a: 1, e: 0.0167 });
    expect(near).toBeCloseTo(0.9833, 4);
    expect(far).toBeCloseTo(1.0167, 4);
  });

  it("gives Mars between about 0.37 and 2.68 AU from the Earth", () => {
    const [near, far] = orbitSpan({ a: 1.524, e: 0.0934 }, { a: 1, e: 0.0167 });
    expect(near).toBeCloseTo(0.365, 2);
    expect(far).toBeCloseTo(2.68, 2);
  });
});

describe("rulerOut", () => {
  it("says how long light takes over one AU", () => {
    expect(rulerOut("Jorda", "sola", 1, [0.98, 1.02])).toContain("8,3 min");
  });
});
