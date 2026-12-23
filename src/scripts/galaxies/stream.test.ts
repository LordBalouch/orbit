import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  T_END,
  looseShare,
  makeStream,
  stepStream,
  streamDone,
  streamHtml,
  streamOut,
} from "./stream.ts";

describe("star streams", () => {
  it("starts with every star still held by the dwarf", () => {
    const s = makeStream();
    expect(looseShare(s)).toBeLessThan(0.02);
    expect(streamDone(s)).toBe(false);
  });

  it("tears off most of the dwarf in four close passes over three billion years", () => {
    const s = makeStream();
    while (!streamDone(s)) stepStream(s);
    expect(s.t).toBe(T_END);
    expect(s.passes).toBe(4);
    expect(looseShare(s)).toBeGreaterThan(0.5);
    expect(looseShare(s)).toBeLessThan(0.9);
  });

  it("keeps the dwarf on an orbit between about 16 and 60 kpc", () => {
    const s = makeStream();
    let near = 99;
    let far = 0;
    while (!streamDone(s)) {
      stepStream(s);
      const r = Math.hypot(s.dwarf[0], s.dwarf[1]);
      near = Math.min(near, r);
      far = Math.max(far, r);
    }
    expect(near).toBeGreaterThan(14);
    expect(near).toBeLessThan(18);
    expect(far).toBeLessThan(61);
  });

  it("sits under See", () => {
    const s = makeStream();
    expect(streamHtml(s, false)).toContain("stream-sim");
    expect(streamOut(s)).toContain("0 %");
    expect(galaxyGroupOf("Stjernestrømmer")).toBe("see");
    expect(galaxyGroupOf("Star streams")).toBe("see");
  });
});
