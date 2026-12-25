import { describe, expect, it } from "vitest";
import { limitOf, nakedEyeOut, seenUnder, sliderOfLimit } from "./naked-eye.ts";

describe("the farthest you can see with the naked eye", () => {
  it("shows no other galaxy from the city", () => {
    expect(seenUnder(3, true)).toEqual([]);
    expect(nakedEyeOut(3)).toContain("ingen andre galakser");
  });
  it("shows Andromeda from the countryside, and M81 only at the darkest", () => {
    expect(seenUnder(6, true).map((s) => s.name)).toContain("Andromedagalaksen");
    expect(nakedEyeOut(6.8)).toContain("Triangelgalaksen, lys som dro");
    expect(nakedEyeOut(7.5)).toContain("Bodes galakse (M81), lys som dro for 12 millioner år");
  });
  it("hides the Magellanic Cloud from Norway", () => {
    expect(seenUnder(7.5, true).map((s) => s.name)).not.toContain("Den store magellanske sky");
  });
  it("turns the slider into magnitude and back", () => {
    expect(limitOf(sliderOfLimit(6))).toBeCloseTo(6, 2);
  });
});
