import { describe, expect, it } from "vitest";
import { inEarthFrame, records } from "./belt.ts";

const D = {
  name: ["1 Ceres", "Tiny", "Far", "Sungrazer", "Tilted", "Backwards", "Long"],
  a: [2.77, 1.5, 500, 1.2, 3, 20, 300],
  e: [0.08, 0.1, 0.85, 0.9, 0.1, 0.3, 0.99],
  i: [10.6, 5, 12, 22, 80, 160, 30],
  diameter: [940, 0.01, null, 5, null, 50, null],
  dwarf: [1, 0, 0, 0, 0, 0, 0],
};

describe("records", () => {
  it("finds each record", () => {
    const got = Object.fromEntries(records(D).map((r) => [r.en, D.name[r.index]]));
    expect(got.Biggest).toBe("1 Ceres");
    expect(got["Smallest measured"]).toBe("Tiny");
    expect(got["Farthest out"]).toBe("Far");
    expect(got["Nearest the Sun"]).toBe("Sungrazer");
    expect(got["Most tilted"]).toBe("Tilted");
    expect(got["Goes backwards"]).toBe("Backwards");
    expect(got["Most stretched"]).toBe("Long");
  });
});

const circle =
  (period: number, r: number) =>
  (t: number): [number, number, number] => [
    r * Math.cos((2 * Math.PI * t) / period),
    r * Math.sin((2 * Math.PI * t) / period),
    0,
  ];
describe("inEarthFrame", () => {
  it("holds a body that goes round with the Earth still", () => {
    const path = inEarthFrame(circle(365.25, 1.2), circle(365.25, 1), 0, 365.25, 5);
    for (let k = 0; k < 5; k++) {
      expect(path[k * 3]).toBeCloseTo(1.2, 5);
      expect(path[k * 3 + 1]).toBeCloseTo(0, 5);
    }
  });
});
