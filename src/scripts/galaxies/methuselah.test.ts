import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { methuselahHtml, methuselahOut, overAge, tooOld } from "./methuselah.ts";

describe("the Methuselah star", () => {
  it("was older than the universe in 2013, but inside the error bar", () => {
    expect(overAge(0)).toBe(true);
    expect(tooOld(0)).toBe(false);
    expect(methuselahOut(0)).toContain("innenfor feilmarginen");
  });

  it("is younger than the universe with the star's own mix", () => {
    expect(overAge(1)).toBe(false);
    expect(overAge(3)).toBe(false);
    expect(methuselahOut(3)).toContain("Yngre enn universet");
  });

  it("sits under History", () => {
    expect(methuselahHtml(0)).toContain('data-act="methuselah"');
    expect(galaxyGroupOf("Metusalem-stjerna")).toBe("history");
  });
});
