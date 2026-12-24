import { describe, expect, it } from "vitest";
import { MOVERS, dipoleKelvin, skyAt } from "./dipole.ts";

describe("our speed through the universe", () => {
  it("warms the sky ahead by 3.36 thousandths of a degree for the Sun", () => {
    expect(dipoleKelvin(MOVERS[0].speed) * 1000).toBeCloseTo(3.36, 2);
  });

  it("maps the middle and the edges of the sky", () => {
    const [l, b] = skyAt(0, 0) ?? [NaN, NaN];
    expect(l).toBeCloseTo(0);
    expect(b).toBeCloseTo(0);
    expect(skyAt(0, 1)?.[1]).toBeCloseTo(90);
    expect(skyAt(1, 0)?.[0]).toBeCloseTo(270);
    expect(skyAt(2, 0.9)).toBeNull();
  });
});
