import { describe, expect, it } from "vitest";
import { MEASURED, bubbleAge, fermiHtml, fermiOut } from "./fermi.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("the Fermi bubbles", () => {
  it("were blown 6–9 million years ago at the measured speed", () => {
    expect(bubbleAge(MEASURED)).toBeGreaterThan(6);
    expect(bubbleAge(MEASURED)).toBeLessThan(9);
  });

  it("are younger the faster they grew", () => {
    expect(bubbleAge(2000)).toBeCloseTo(bubbleAge(1000) / 2, 6);
  });

  it("shows NASA's picture and sits under See", () => {
    expect(fermiHtml(MEASURED)).toContain("images-assets.nasa.gov");
    expect(fermiOut(MEASURED)).toContain("7,5 millioner år");
    expect(galaxyGroupOf("Fermi-boblene")).toBe("see");
  });
});
