import { describe, expect, it } from "vitest";
import {
  IMPACT,
  intruderZ,
  makeWheel,
  squeezedShare,
  stepWheel,
  wheelDone,
  wheelHtml,
  wheelOut,
} from "./cartwheel.ts";
import { galaxyGroupOf } from "./groups.ts";

function runTo(t: number, offset = 0): ReturnType<typeof makeWheel> {
  const w = makeWheel(offset);
  while (w.t < t && !wheelDone(w)) stepWheel(w);
  return w;
}

describe("the Cartwheel Galaxy", () => {
  it("crosses the disc at the moment of impact", () => {
    expect(intruderZ(IMPACT)).toBeCloseTo(0, 9);
    expect(intruderZ(0)).toBeLessThan(-30);
  });

  it("stays calm before the hit and squeezes a ring after it", () => {
    expect(squeezedShare(runTo(IMPACT - 10))).toBeLessThan(0.06);
    expect(squeezedShare(runTo(IMPACT + 50))).toBeGreaterThan(0.15);
  });

  it("counts down to the crash and then up", () => {
    expect(wheelOut(makeWheel(0))).toContain("treffer om");
    expect(wheelOut(runTo(IMPACT + 50))).toContain("millioner år siden");
  });

  it("sits under Try it yourself", () => {
    expect(wheelHtml(makeWheel(2), false)).toContain("data-wheel");
    expect(galaxyGroupOf("Vognhjulgalaksen")).toBe("try");
  });
});
