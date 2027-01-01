import { describe, expect, it } from "vitest";
import { FROM_NM, SPECTRA, TO_NM, distanceFromZ, missNm, spectrum } from "./spectrum.ts";

const at = (values: number[], nm: number) =>
  values[Math.round(((nm - FROM_NM) / (TO_NM - FROM_NM)) * (values.length - 1))];

describe("measuring a redshift", () => {
  it("puts dark lines in a galaxy and bright ones in a quasar where they really fall", () => {
    const coma = SPECTRA.find((s) => s.key === "ngc4889");
    const quasar = SPECTRA.find((s) => s.key === "3c273");
    if (!coma || !quasar) throw new Error("missing");
    const c = spectrum(coma);
    expect(at(c, 589.3 * 1.0217)).toBeLessThan(at(c, 589.3) - 0.1);
    const q = spectrum(quasar);
    expect(at(q, 486.13 * 1.158)).toBeGreaterThan(at(q, 486.13) + 0.3);
  });

  it("misses by nothing at the true redshift and more further off", () => {
    for (const s of SPECTRA) {
      expect(missNm(s, s.z)).toBeCloseTo(0, 10);
      expect(missNm(s, s.z + 0.01)).toBeGreaterThan(4);
    }
  });

  it("turns redshifts into distances that grow outward", () => {
    const d = SPECTRA.map((s) => distanceFromZ(s.z));
    expect(d[0] / 1e6).toBeGreaterThan(55);
    expect(d[0] / 1e6).toBeLessThan(65);
    expect(d[1] / 1e6).toBeGreaterThan(300);
    expect(d[2] / 1e9).toBeGreaterThan(2);
    expect(d[2] / 1e9).toBeLessThan(2.3);
  });
});
