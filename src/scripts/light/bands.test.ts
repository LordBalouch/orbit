import { describe, expect, it } from "vitest";
import { airHeightKm, bandAt, sizeLike } from "./bands.ts";
import { big, frequency, length } from "./format.ts";

describe("the spectrum", () => {
  it("names the bands", () => {
    expect(bandAt(5.5e-7).key).toBe("visible");
    expect(bandAt(0.21).key).toBe("micro");
    expect(bandAt(1e-10).key).toBe("x");
    expect(bandAt(10).key).toBe("radio");
  });

  it("lets visible light and radio down, and stops X-rays high up", () => {
    expect(airHeightKm(5.5e-7)).toBe(0);
    expect(airHeightKm(0.21)).toBe(0);
    expect(airHeightKm(1e-9)).toBeGreaterThan(30);
    expect(airHeightKm(50)).toBeGreaterThan(100);
  });

  it("compares a wave with something of its size", () => {
    expect(sizeLike(1e-10)).toBe("et atom");
    expect(sizeLike(1.5)).toBe("et menneske");
  });

  it("writes lengths, frequencies and big numbers", () => {
    expect(length(6.5628e-7)).toBe("656 nm");
    expect(length(0.21)).toBe("21 cm");
    expect(frequency(1.42e9)).toBe("1,42 GHz");
    expect(big(1.7e16)).toBe("1,7 · 10¹⁶");
  });
});
