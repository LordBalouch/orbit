import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PICTURES } from "./pictures.ts";
import { monthAges, pickPicture, pictureFor } from "./month-pictures.ts";
import { SCALES } from "./timeline.ts";

const ROOT = new URL("../../../public/img/calendar/", import.meta.url);
/** A picture from a time, for the tests. */
const at = (age: number) => ({ ...PICTURES[0], file: `${age}`, age });

describe("the month pictures", () => {
  it("are all there, large and small, with a credit, a licence and a source", () => {
    for (const p of PICTURES) {
      expect(existsSync(new URL(p.file, ROOT))).toBe(true);
      expect(existsSync(new URL(`small/${p.file}`, ROOT))).toBe(true);
      expect(p.credit.length).toBeGreaterThan(2);
      expect(p.license).toMatch(/^(PD|CC BY(-SA)? \d\.\d)$/);
      expect(p.source).toMatch(/^https:\/\//);
    }
  });

  it("split the year into months from the span down to now, and on into the future", () => {
    expect(monthAges(0, 365)).toEqual([365, 334]);
    const [from, to] = monthAges(11, 365);
    expect(from).toBeCloseTo(31);
    expect(to).toBe(0);
    expect(monthAges(0, 365, true)).toEqual([-0, -31]);
  });

  it("pick the picture nearest the middle of the time, or the nearest one if none is in it", () => {
    const pool = [at(100), at(60), at(45), at(10)];
    expect(pickPicture(pool, 60, 40).file).toBe("45");
    expect(pickPicture(pool, 40, 20).file).toBe("45");
    expect(pickPicture(pool, -1, -30).file).toBe("10");
  });

  it("give each calendar a picture from its own time for most of its months", () => {
    for (const [scale, span] of Object.entries(SCALES)) {
      const files = new Set<string>();
      for (let m = 0; m < 12; m++) files.add(pictureFor(scale, span, m).file);
      expect(files.size).toBeGreaterThanOrEqual(8);
    }
    expect(pictureFor("universe", SCALES.universe, 0).file).toBe("cmb.jpg");
    expect(pictureFor("universe", SCALES.universe, 11).file).toBe("blue-marble.jpg");
    expect(pictureFor("earth", SCALES.earth, 0).file).toBe("hadean.jpg");
  });
});
