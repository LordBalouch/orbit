import { describe, expect, it } from "vitest";
import { lastSeen, seenWords, seenYear } from "./lighttime.ts";

describe("what they see of the Earth", () => {
  it("goes back a year for each light year", () => {
    expect(seenYear(65, 2026.5)).toBeCloseTo(1961.5);
    expect(lastSeen(1961.5)?.year).toBe(1961);
    expect(lastSeen(1968.9)?.year).toBe(1961);
    expect(lastSeen(1969)?.year).toBe(1969);
    expect(lastSeen(-5000)).toBeNull();
  });

  it("writes years before Christ and says whether radio has got there", () => {
    const far = seenWords(2700, 2026);
    expect(far).toMatch(/f\.Kr\.|BC/);
    expect(far).toMatch(/Ingen radio|No radio/);
    expect(seenWords(25, 2026)).toMatch(/Lekkasjen|leak/);
  });
});
