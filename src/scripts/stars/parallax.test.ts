import { describe, expect, it } from "vitest";
import { angleWords, coinAt, parallax, parallaxSvg } from "./parallax.ts";

const x = (svg: string) => Number(/<circle cx="([\d.]+)" cy="40"/.exec(svg)?.[1]);

describe("the parallax", () => {
  it("is one over the distance in parsecs", () => {
    expect(parallax(1.302)).toBeCloseTo(0.768, 3);
    expect(parallax(100)).toBeCloseTo(0.01);
  });

  it("puts a coin a few km away for the nearest star", () => {
    expect(coinAt(0.768)).toBeCloseTo(5.37, 1);
    expect(angleWords(0.01)).toMatch(/10 milli/);
  });

  it("moves the star the other way from the Earth, across the line of sight", () => {
    expect(x(parallaxSvg(90))).toBeGreaterThan(125);
    expect(x(parallaxSvg(270))).toBeLessThan(125);
  });
});
