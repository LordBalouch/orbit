import { describe, expect, it } from "vitest";
import { STARS, enceladusHtml, enceladusOut, stretch } from "./enceladus.ts";
import { galaxyGroupOf } from "./groups.ts";

/** Mean speed round the centre of one group. */
function mean(kind: string): number {
  const g = STARS.filter((s) => s[2] === kind);
  return g.reduce((a, s) => a + s[1], 0) / g.length;
}

describe("Gaia-Enceladus", () => {
  it("draws the sausage long and thin, and the disk the other way", () => {
    expect(stretch("sausage")).toBeGreaterThan(4);
    expect(stretch("disk")).toBeLessThan(2);
  });

  it("has the disk going round and the sausage hardly at all", () => {
    expect(mean("disk")).toBeGreaterThan(190);
    expect(Math.abs(mean("sausage"))).toBeLessThan(10);
  });

  it("lights the sausage on the button, and sits under History", () => {
    expect(enceladusOut(false)).not.toContain("enc-lit");
    expect(enceladusOut(true)).toContain("enc-lit");
    expect(enceladusHtml(false)).toContain("Sequoia");
    expect(galaxyGroupOf("Gaia-Enceladus")).toBe("history");
  });
});
