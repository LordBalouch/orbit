import { describe, expect, it } from "vitest";
import { countTo, erassOut, erassZ, mollweide } from "./erosita.ts";

describe("the eROSITA sky", () => {
  it("puts the centre in the middle, the poles on top and bottom, l = 90° to the left", () => {
    const [x0, y0] = mollweide(0, 0);
    expect(x0).toBeCloseTo(0);
    expect(y0).toBeCloseTo(0);
    expect(mollweide(0, 90)[1]).toBeCloseTo(1);
    expect(mollweide(90, 0)[0]).toBeCloseTo(-1);
    expect(mollweide(270, 0)[0]).toBeCloseTo(1);
  });

  it("runs the slider from z 0.02 to 1.3 and counts what is closer", () => {
    expect(erassZ(0)).toBeCloseTo(0.02);
    expect(erassZ(100)).toBeCloseTo(1.3);
    const f = { l: [200, 300, 250], b: [0, 10, -20], z: [0.05, 0.3, 0.9] };
    expect(countTo(f, 0.3)).toBe(2);
    expect(erassOut(f, 1)).toContain("<b>3</b>");
  });
});
