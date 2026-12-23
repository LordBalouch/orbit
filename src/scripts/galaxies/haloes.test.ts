import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { MILKY_WAY_STARS, haloFor, haloOf, haloesHtml, radiusOf, starsOf } from "./haloes.ts";

describe("Dark matter haloes", () => {
  it("weighs the stars from the K light", () => {
    expect(starsOf(3.28)).toBeCloseTo(0.6, 5);
    expect(starsOf(-23.4)).toBeGreaterThan(1e10);
  });

  it("gives the Milky Way a halo of a few million million suns, some 200–300 kpc across", () => {
    const h = haloFor(null, MILKY_WAY_STARS);
    expect(h?.halo).toBeGreaterThan(1e12);
    expect(h?.halo).toBeLessThan(4e12);
    expect(h?.r).toBeGreaterThan(0.2);
    expect(h?.r).toBeLessThan(0.3);
  });

  it("gives dwarfs far more dark matter per star", () => {
    const dwarf = haloOf(1e8) / 1e8;
    const big = haloOf(5e10) / 5e10;
    expect(dwarf).toBeGreaterThan(big * 3);
  });

  it("makes R200 grow as the cube root", () => {
    expect(radiusOf(8e12) / radiusOf(1e12)).toBeCloseTo(2, 5);
  });

  it("has no halo without light", () => {
    expect(haloFor(null)).toBeNull();
  });

  it("writes the box and lands under try", () => {
    const h = haloFor(null, MILKY_WAY_STARS);
    if (!h) throw new Error("no halo");
    expect(haloesHtml(false, h, h, 0.77)).toContain('data-act="haloes"');
    expect(galaxyGroupOf("Mørk materie-briller")).toBe("try");
  });
});
