import { describe, expect, it } from "vitest";
import { CRITICAL, PROTONS_ALL, PROTONS_ORDINARY, emptinessHtml } from "./emptiness.ts";

describe("how empty the universe is", () => {
  it("has a critical density of about five protons per cubic metre", () => {
    expect(CRITICAL).toBeCloseTo(8.6e-27, 28);
    expect(PROTONS_ALL).toBeCloseTo(5.1, 1);
  });
  it("has a quarter of a proton of ordinary matter per cubic metre", () => {
    expect(PROTONS_ORDINARY).toBeCloseTo(0.25, 2);
    expect(emptinessHtml()).toContain("1,6 meter");
  });
});
