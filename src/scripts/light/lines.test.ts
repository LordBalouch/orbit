import { describe, expect, it } from "vitest";
import { check, ELEMENTS, linesOf, SOURCES } from "./lines.ts";

describe("the bar codes", () => {
  it("only uses elements that exist in every answer", () => {
    const keys = new Set(ELEMENTS.map((e) => e.key));
    for (const s of SOURCES) for (const k of s.answer) expect(keys.has(k)).toBe(true);
  });

  it("keeps the lines in visible light", () => {
    for (const nm of linesOf(ELEMENTS.map((e) => e.key))) {
      expect(nm).toBeGreaterThan(380);
      expect(nm).toBeLessThan(720);
    }
  });

  it("tells missing from extra", () => {
    expect(check(new Set(["H"]), ["H", "He"])).toEqual({ missing: 1, extra: 0, right: false });
    expect(check(new Set(["H", "Na"]), ["H"])).toEqual({ missing: 0, extra: 1, right: false });
    expect(check(new Set(["O", "N2+"]), ["O", "N2+"]).right).toBe(true);
  });
});
