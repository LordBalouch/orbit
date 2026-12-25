import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type SupernovaFile, bestOf, fainterThan, fitOf } from "./supernovae.ts";

const sn = JSON.parse(
  readFileSync(new URL("../../../public/data/cosmos/supernovae.json", import.meta.url), "utf8"),
) as SupernovaFile;

describe("the supernovae that revealed the acceleration", () => {
  it("want about two thirds dark energy", () => {
    const best = bestOf(sn);
    expect(best.darkEnergy).toBeGreaterThan(0.6);
    expect(best.darkEnergy).toBeLessThan(0.72);
  });
  it("rule out a universe without dark energy", () => {
    const best = bestOf(sn);
    expect(Math.sqrt(fitOf(sn, 0).chi2 - best.chi2)).toBeGreaterThan(10);
  });
  it("are fainter at z = 0.5 with dark energy", () => {
    expect(fainterThan(0.67, 0.5)).toBeGreaterThan(0.2);
    expect(fainterThan(0, 0.5)).toBe(0);
  });
});
