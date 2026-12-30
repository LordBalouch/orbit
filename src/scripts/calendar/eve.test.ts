import { describe, expect, it } from "vitest";
import { beforeAt, clockAt, pointOf } from "./eve.ts";

describe("New Year's Eve as a clock", () => {
  it("plays from the whole day to midnight, a power of ten at a time", () => {
    expect(beforeAt(0)).toBe(86400);
    expect(beforeAt(1)).toBe(0);
    expect(beforeAt(1 / 7)).toBeCloseTo(8640);
    expect(beforeAt(0.5)).toBeLessThan(beforeAt(0.4));
  });

  it("finds the point of the playing again", () => {
    for (const before of [86400, 3600, 60, 1, 0.13, 0.0115])
      expect(beforeAt(pointOf(before))).toBeCloseTo(before, 6);
    expect(pointOf(0)).toBe(1);
  });

  it("shows the time on the clock to the hundredth, cut, not rounded", () => {
    expect(clockAt(86400)).toBe("00:00:00,00");
    expect(clockAt(3600)).toBe("23:00:00,00");
    expect(clockAt(0.13)).toBe("23:59:59,87");
    expect(clockAt(0.004)).toBe("23:59:59,99");
    expect(clockAt(0)).toBe("00:00:00,00");
  });
});
