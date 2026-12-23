import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { PLACES, hereHtml, hereOut, placeXY } from "./you-are-here.ts";

describe("You are here", () => {
  it("puts Sgr A* at the centre", () => {
    const [x, y] = placeXY(PLACES[PLACES.length - 1]);
    expect(Math.hypot(x, y)).toBeLessThan(0.01);
  });

  it("puts the Orion Nebula close to the Sun, a bit further out", () => {
    const [x, y] = placeXY(PLACES[0]);
    expect(Math.hypot(x, y)).toBeGreaterThan(8.15);
    expect(Math.hypot(x, y)).toBeLessThan(8.6);
  });

  it("puts the Eagle Nebula nearer the centre than the Sun and the Double Cluster further out", () => {
    expect(Math.hypot(...placeXY(PLACES[1]))).toBeLessThan(7);
    expect(Math.hypot(...placeXY(PLACES[3]))).toBeGreaterThan(9);
  });

  it("draws a map and lands among what you see", () => {
    expect(hereOut(0)).toContain("<svg");
    expect(hereHtml(0)).toContain("data-here-out");
    expect(galaxyGroupOf("Du er her")).toBe("see");
  });
});
