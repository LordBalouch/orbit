import { describe, expect, it } from "vitest";
import { NOTES, crossed } from "./music.ts";

describe("crossed", () => {
  it("counts a crossing of the line going the planets' way", () => {
    expect(crossed(-0.01, 0.02)).toBe(true);
    expect(crossed(0.02, -0.01)).toBe(false);
    expect(crossed(0.1, 0.2)).toBe(false);
  });

  it("does not count the jump across the far side", () => {
    expect(crossed(-3.1, 3.1)).toBe(false);
  });
});

describe("NOTES", () => {
  it("go lower the further out", () => {
    const order = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
    const hz = order.map((n) => NOTES[n]);
    for (let i = 1; i < hz.length; i++) expect(hz[i]).toBeLessThan(hz[i - 1]);
  });
});
