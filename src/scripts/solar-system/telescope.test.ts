import { describe, expect, it } from "vitest";
import { eyepieceSvg, scopeWords, skyView } from "./telescope.ts";

const JUPITER_KM = 69911;

describe("skyView", () => {
  it("gives the true size and a full disc at opposition", () => {
    const sky = skyView([5.2, 0, 0], [1, 0, 0], JUPITER_KM, null, []);
    // Jupiter 4.2 AU away is about 46″ wide.
    expect(sky.size).toBeGreaterThan(45);
    expect(sky.size).toBeLessThan(47);
    expect(sky.lit).toBeCloseTo(1, 5);
    expect(sky.elongation).toBeCloseTo(180, 5);
  });

  it("shows an inner planet near the Sun as a thin crescent", () => {
    const sky = skyView([0.7, 0.1, 0], [1, 0, 0], 6052, null, []);
    expect(sky.lit).toBeLessThan(0.2);
    expect(sky.elongation).toBeLessThan(20);
    expect(scopeWords("Venus", sky, 2)).toContain("opplyst");
  });

  it("tilts the rings by the angle between the pole and the line of sight", () => {
    const open = skyView([10, 0, 0], [1, 0, 0], 58232, [1, 0, 0], []);
    expect(open.ring?.tilt).toBeCloseTo(90, 5);
    const edge = skyView([10, 0, 0], [1, 0, 0], 58232, [0, 0, 1], []);
    expect(edge.ring?.tilt).toBeCloseTo(0, 5);
    expect(scopeWords("Saturn", edge, 2)).toContain("kant");
  });

  it("puts a moon east of the planet to the left and hides one behind it", () => {
    const sky = skyView([5.2, 0, 0], [1, 0, 0], JUPITER_KM, null, [
      { name: "Io", rel: [0, 0.002, 0], rKm: 1822 },
      { name: "Europa", rel: [0.003, 0, 0], rKm: 1561 },
    ]);
    const [io, europa] = sky.moons;
    expect(io.x).toBeLessThan(0);
    expect(io.hidden).toBe(false);
    expect(europa.hidden).toBe(true);
  });
});

describe("eyepieceSvg", () => {
  const sky = skyView([5.2, 0, 0], [1, 0, 0], JUPITER_KM, null, [
    { name: "Ganymedes", rel: [0, 0.005, 0], rKm: 2634 },
  ]);
  it("shows the bright moons in a telescope but not to the eye", () => {
    expect(eyepieceSvg(sky, 2, "#fff")).toContain("Ganymedes");
    expect(eyepieceSvg(sky, 0, "#fff")).not.toContain("Ganymedes");
  });
});
