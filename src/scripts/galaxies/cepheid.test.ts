import { describe, expect, it } from "vitest";
import { CEPHEIDS, absolute, apparent, cepheidHtml, cepheidOut, lyOf, solve } from "./cepheid.ts";

describe("Cepheids", () => {
  it("follows Leavitt's law", () => {
    expect(absolute(10)).toBeCloseTo(-4.05, 5);
    expect(absolute(100)).toBeLessThan(absolute(10));
  });

  it("puts δ Cephei close to its parallax", () => {
    const d = CEPHEIDS[0];
    const ly = solve(d.period, d.m);
    expect(Math.abs(ly - d.known) / d.known).toBeLessThan(0.12);
  });

  it("gets the others right, since their brightness comes from the distance", () => {
    for (const c of CEPHEIDS.slice(1)) expect(solve(c.period, c.m) / c.known).toBeCloseTo(1, 5);
  });

  it("gives Hubble's M100 Cepheids a brightness about 25", () => {
    expect(CEPHEIDS[3].m).toBeGreaterThan(24.5);
    expect(CEPHEIDS[3].m).toBeLessThan(26);
  });

  it("is fainter further away", () => {
    expect(apparent(-4, 1000)).toBeGreaterThan(apparent(-4, 100));
    expect(apparent(-4, 1000) - apparent(-4, 100)).toBeCloseTo(5, 5);
  });

  it("says hit at the right distance and too faint beyond", () => {
    const c = CEPHEIDS[2];
    expect(cepheidOut(2, solve(c.period, c.m))).toMatch(/Treff|Hit/);
    expect(cepheidOut(2, solve(c.period, c.m) * 3)).toMatch(/For svak|Too faint/);
    expect(cepheidOut(2, solve(c.period, c.m) / 3)).toMatch(/For sterk|Too bright/);
  });

  it("spans 100 to 100 million light years", () => {
    expect(lyOf(0)).toBeCloseTo(100, 5);
    expect(lyOf(1000)).toBeCloseTo(1e8, 0);
    expect(cepheidHtml(0, 1000)).toContain("data-cepheid");
  });
});
