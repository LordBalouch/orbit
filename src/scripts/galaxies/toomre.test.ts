import { describe, expect, it } from "vitest";
import { makeToomre, stepToomre, tailShare, toomreDone, toomreHtml, toomreOut } from "./toomre.ts";

function run(peri: number, prograde: boolean) {
  const s = makeToomre(peri, prograde);
  while (!toomreDone(s)) stepToomre(s);
  return s;
}

describe("Toomre", () => {
  it("passes as close as asked", () => {
    for (const peri of [0.4, 1, 2]) {
      const s = run(peri, true);
      expect(s.gap).toBeGreaterThan(peri * 0.9);
      expect(s.gap).toBeLessThan(peri * 1.1);
      expect(s.closest).toBeGreaterThan(0);
    }
  });

  it("starts with calm disks", () => {
    const s = makeToomre(1, true);
    for (let k = 0; k < 100; k++) stepToomre(s);
    expect(tailShare(s)).toBe(0);
  });

  it("throws out tails only when the disks spin with the orbit", () => {
    const pro = tailShare(run(0.8, true));
    const retro = tailShare(run(0.8, false));
    expect(pro).toBeGreaterThan(0.1);
    expect(retro).toBeLessThan(pro / 3);
  });

  it("gives fewer tails for a wider pass", () => {
    expect(tailShare(run(2, true))).toBeLessThan(tailShare(run(0.8, true)));
  });

  it("writes the box", () => {
    const s = run(1, true);
    expect(toomreHtml(s, false)).toContain("data-toomre");
    expect(toomreOut(s)).toMatch(/haler|tails/);
  });
});
