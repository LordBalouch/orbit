import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RUNGS } from "./ladder.ts";
import { RUNG_PICTURES } from "./pictures.ts";

const ROOT = new URL("../../../public/img/", import.meta.url);

describe("the rung pictures", () => {
  it("one for each rung, there, with a credit, a licence and a source", () => {
    for (const rung of RUNGS) {
      const p = RUNG_PICTURES[rung.key];
      expect(existsSync(new URL(p.file, ROOT))).toBe(true);
      expect(p.credit.length).toBeGreaterThan(2);
      expect(p.license).toMatch(/^(PD|CC BY(-SA)? \d\.\d( IGO)?)$/);
      expect(p.source).toMatch(/^https:\/\//);
      expect(p.caption[0].length).toBeGreaterThan(20);
    }
  });
});
