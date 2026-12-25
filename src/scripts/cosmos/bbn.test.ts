import { describe, expect, it } from "vitest";
import {
  PLANCK_ETA,
  baryonShareOf,
  bbnOut,
  deuteriumOf,
  etaOf,
  heliumOf,
  lithiumOf,
  sliderOfEta,
} from "./bbn.ts";

describe("the first three minutes", () => {
  it("makes a quarter helium and the measured deuterium at Planck's value", () => {
    expect(heliumOf(PLANCK_ETA)).toBeCloseTo(0.247, 3);
    expect(deuteriumOf(PLANCK_ETA) / 1e-5).toBeCloseTo(2.46, 1);
    expect(baryonShareOf(PLANCK_ETA)).toBeCloseTo(0.049, 3);
  });
  it("makes three times too much lithium", () => {
    expect(lithiumOf(PLANCK_ETA) / 1.58e-10).toBeGreaterThan(3);
    expect(bbnOut(PLANCK_ETA)).toContain("litiumproblemet");
  });
  it("turns the slider into η and back", () => {
    expect(etaOf(sliderOfEta(6))).toBeCloseTo(6, 1);
  });
});
