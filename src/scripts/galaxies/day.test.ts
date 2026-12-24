import { describe, expect, it } from "vitest";
import { clockText, dayHtml, dayOut, gyrAt, hourOf } from "./day.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("the Milky Way's history as one day", () => {
  it("starts at midnight and ends at the next", () => {
    expect(hourOf(13.6)).toBe(0);
    expect(hourOf(0)).toBe(24);
    expect(gyrAt(hourOf(4.6))).toBeCloseTo(4.6, 9);
  });

  it("brings the Sun a little before four and people two seconds before midnight", () => {
    expect(clockText(hourOf(4.6))).toBe("15:52:56");
    expect(clockText(hourOf(0.0003))).toBe("23:59:58");
  });

  it("says one billion in the singular", () => {
    expect(dayOut(24)).toContain("1 milliard år siden");
    expect(dayOut(24)).not.toContain("1 milliarder");
  });

  it("dims what has not happened yet", () => {
    expect(dayOut(12)).toContain("day-ahead");
    expect(dayOut(24)).not.toContain("day-ahead");
  });

  it("sits under History", () => {
    expect(dayHtml(15.88)).toContain("data-day");
    expect(galaxyGroupOf("Melkeveiens historie som ett døgn")).toBe("history");
  });
});
