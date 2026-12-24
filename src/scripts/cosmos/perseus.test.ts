import { describe, expect, it } from "vitest";
import { HEARING, hzAt, periodText, perseusOut } from "./perseus.ts";

describe("Perseus sings", () => {
  it("swings once in about ten million years", () => {
    const years = 1 / hzAt(0) / 3.15576e7;
    expect(years).toBeGreaterThan(9e6);
    expect(years).toBeLessThan(11e6);
    expect(periodText(hzAt(0))).toMatch(/^9,8 millioner år$|^9\.8 million years$/);
  });

  it("is the B flat above middle C after 57 octaves", () => {
    expect(hzAt(57)).toBeCloseTo(466.16);
    expect(hzAt(56)).toBeCloseTo(233.08);
  });

  it("can be heard from octave 53", () => {
    expect(hzAt(52)).toBeLessThan(HEARING);
    expect(hzAt(53)).toBeGreaterThan(HEARING);
    expect(perseusOut(52)).toContain("1 ");
    expect(perseusOut(53)).not.toContain("warn");
  });

  it("names the swing in fitting units", () => {
    expect(periodText(1)).toMatch(/^(1 sekund|1 second)$/);
    expect(periodText(1 / 86400 / 3)).toMatch(/3 døgn|3 days/);
    expect(periodText(400)).toMatch(/2,5 millisekunder|2\.5 milliseconds/);
  });
});
