import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { countHtml, countOut, hit, inTarget, makeField, skyFrom } from "./count.ts";

describe("Count the galaxies", () => {
  it("draws about as many galaxies as the Ultra Deep Field has", () => {
    const n = makeField(1).length;
    expect(n).toBeGreaterThan(200);
    expect(n).toBeLessThan(250);
  });

  it("puts a countable number in the marked square", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const k = inTarget(makeField(seed)).length;
      expect(k).toBeGreaterThan(5);
      expect(k).toBeLessThan(30);
    }
  });

  it("finds a galaxy under a click, only in the marked square", () => {
    const field = makeField(1);
    const i = inTarget(field)[0];
    expect(hit(field, field[i].x, field[i].y)).toBe(i);
    const outside = field.findIndex((_, j) => !inTarget(field).includes(j));
    expect(hit(field, field[outside].x, field[outside].y)).toBe(-1);
  });

  it("multiplies a full count up to around a hundred billion", () => {
    const k = inTarget(makeField(1)).length;
    expect(skyFrom(k)).toBeGreaterThan(5e10);
    expect(skyFrom(k)).toBeLessThan(3e11);
  });

  it("writes the box and lands under try", () => {
    expect(countOut(3, 14, true)).toMatch(/3 av 14|3 of 14/);
    expect(countHtml(0, 14, false)).toContain("count-sim");
    expect(galaxyGroupOf("Tell galaksene")).toBe("try");
  });
});
