import { describe, expect, it } from "vitest";
import { lymanZOf, sliderOfLymanZ, spectrumOf, throughAt } from "./lyman.ts";

const meanBetween = (zq: number, from: number, to: number) => {
  const s = spectrumOf(zq).filter((p) => p.nm / (1 + zq) > from && p.nm / (1 + zq) < to);
  return s.reduce((a, p) => a + p.flux, 0) / s.length;
};

describe("the forest in front of the quasars", () => {
  it("lets most light through at z = 2 and little at z = 5.5", () => {
    expect(throughAt(2)).toBeGreaterThan(0.8);
    expect(throughAt(5.5)).toBeLessThan(0.15);
  });
  it("is black beyond z = 6", () => {
    expect(meanBetween(7, 112, 118)).toBeLessThan(1e-3);
    expect(meanBetween(3, 100, 118)).toBeGreaterThan(0.3);
  });
  it("turns the slider into redshift and back", () => {
    expect(lymanZOf(sliderOfLymanZ(4))).toBeCloseTo(4, 1);
  });
});
