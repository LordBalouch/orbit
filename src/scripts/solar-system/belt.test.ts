import { describe, expect, it } from "vitest";
import { records } from "./belt.ts";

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
