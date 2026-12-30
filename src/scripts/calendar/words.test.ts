import { describe, expect, it } from "vitest";
import { HISTORY, shortAgo, unitsText } from "./words.ts";

describe("the calendar's words", () => {
  it("writes tens of thousands of years in full", () => {
    expect(shortAgo(15300)).toMatch(/^15\s300 år$/);
    expect(shortAgo(2.8e6)).toBe("2,8 mill. år");
  });

  it("says whose history it is and what a day and a second are", () => {
    expect(HISTORY).toBe("universets historie");
    expect(unitsText()).toMatch(/^én dag er 37,8 millioner år, .* ett sekund 437 år$/);
  });
});
