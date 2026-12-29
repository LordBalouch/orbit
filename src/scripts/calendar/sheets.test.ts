import { describe, expect, it } from "vitest";
import { YEAR_SECONDS } from "./timeline.ts";
import {
  YEAR_SHEET,
  cellAt,
  cellSpan,
  monthSheet,
  pathTo,
  pathToMidnight,
  sheetUnder,
} from "./sheets.ts";

describe("calendar sheets", () => {
  it("lays the months out on their weekdays, with 1 January a Monday", () => {
    expect(monthSheet(0)).toMatchObject({ count: 31, columns: 7, lead: 0 });
    expect(monthSheet(1).lead).toBe(3); // 1 February is the 32nd day: a Thursday
    expect(monthSheet(11)).toMatchObject({ start: 334 * 86400, count: 31 });
  });

  it("goes down from December to the last hundredth of a second", () => {
    const levels = pathToMidnight().map((s) => s.level);
    expect(levels).toEqual(["year", "month", "day", "hour", "minute", "second", "tenth"]);
    const last = pathToMidnight().pop();
    expect(last && cellSpan(last, last.count - 1)[1]).toBeCloseTo(YEAR_SECONDS, 6);
  });

  it("finds the cell a moment falls in", () => {
    expect(cellAt(YEAR_SHEET, 0)).toBe(0);
    expect(cellAt(YEAR_SHEET, YEAR_SECONDS - 1)).toBe(11);
    const december = monthSheet(11);
    expect(cellAt(december, YEAR_SECONDS - 1)).toBe(30);
    expect(cellAt(december, 0)).toBe(-1);
    const day = sheetUnder(december, 30);
    expect(day && cellAt(day, YEAR_SECONDS - 1)).toBe(23);
  });

  it("opens an event where it stands clear of midnight", () => {
    // The Sun, 120 days before midnight: September.
    expect(pathTo(4.567e9).map((s) => s.level)).toEqual(["year", "month"]);
    // The asteroid, 1.5 days before: the hours of 30 December.
    const asteroid = pathTo(66e6);
    expect(asteroid.map((s) => s.level)).toEqual(["year", "month", "day"]);
    expect(asteroid[2].start).toBe(363 * 86400);
    // The Moon landing, 0.13 seconds before: the hundredths.
    expect(pathTo(57).pop()?.level).toBe("tenth");
    // Newton, 0.78 seconds before: the tenths of the last second.
    expect(pathTo(339).pop()?.level).toBe("second");
  });
});
