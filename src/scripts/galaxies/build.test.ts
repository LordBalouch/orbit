import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { buildHtml, buildOut, buildType } from "./build.ts";

describe("Build a galaxy", () => {
  it("starts as a spiral like ours", () => {
    expect(buildType({ bulge: 0.25, gas: 0.15, merged: false })).toBe("Sb");
  });

  it("turns elliptical after a big collision", () => {
    expect(buildType({ bulge: 0.25, gas: 0.15, merged: true })).toBe("E");
  });

  it("loses its arms without gas", () => {
    expect(buildType({ bulge: 0.3, gas: 0.01, merged: false })).toBe("S0");
  });

  it("goes along the fork as the bulge shrinks", () => {
    expect(buildType({ bulge: 0.6, gas: 0.2, merged: false })).toBe("Sa");
    expect(buildType({ bulge: 0.1, gas: 0.2, merged: false })).toBe("Sc");
    expect(buildType({ bulge: 0.02, gas: 0.6, merged: false })).toBe("Irr");
  });

  it("writes the box and lands under try", () => {
    expect(buildOut({ bulge: 0.25, gas: 0.15, merged: false })).toMatch(/Andromeda/);
    expect(buildHtml({ bulge: 0.25, gas: 0.15, merged: false })).toContain("build-sim");
    expect(galaxyGroupOf("Bygg en galakse")).toBe("try");
  });
});
