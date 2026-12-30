import { describe, expect, it } from "vitest";
import {
  FLOOR_DEPTH,
  FLOOR_WIDTH,
  dayAt,
  dayOfMoment,
  dayPlace,
  firstDay,
  floorMetres,
  monthOfDay,
} from "./floor-layout.ts";

describe("the calendar floor", () => {
  it("finds every day where it put it", () => {
    for (let day = 0; day < 365; day++) {
      const p = dayPlace(day);
      expect(dayAt(p.x, p.z)).toBe(day);
      expect(Math.abs(p.x)).toBeLessThan(FLOOR_WIDTH / 2);
      expect(Math.abs(p.z)).toBeLessThan(FLOOR_DEPTH / 2);
    }
  });

  it("puts days side by side, a metre apart, with Monday first", () => {
    const first = dayPlace(0);
    expect(dayPlace(1).x - first.x).toBeCloseTo(1);
    expect(dayPlace(7).z - first.z).toBeCloseTo(1);
    // 1 January is a Monday, at the left of its week.
    expect(dayAt(first.x - 1, first.z)).toBe(-1);
  });

  it("knows the months", () => {
    expect(monthOfDay(0)).toBe(0);
    expect(monthOfDay(firstDay(11))).toBe(11);
    expect(monthOfDay(364)).toBe(11);
    expect(monthOfDay(firstDay(2) - 1)).toBe(1);
  });

  it("finds nothing between the months", () => {
    expect(dayAt(0, -FLOOR_DEPTH / 2 + 0.3)).toBe(-1);
    expect(dayAt(FLOOR_WIDTH, 0)).toBe(-1);
  });

  it("turns moments into days and years into metres", () => {
    expect(dayOfMoment(0)).toBe(0);
    expect(dayOfMoment(365 * 86400)).toBe(364);
    expect(floorMetres(37.77e6)).toBeCloseTo(1, 1);
    // Written history, about 5000 years, is a tenth of a millimetre or so.
    expect(floorMetres(5000) * 1000).toBeCloseTo(0.13, 1);
  });
});
