import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  EVENTS,
  FIRST,
  LAST,
  andromedaThen,
  eventIn,
  hubbleThen,
  leavittHtml,
  leavittOut,
} from "./leavitt.ts";

describe("Leavitt and Hubble", () => {
  it("keeps the events in order inside the slider", () => {
    for (let k = 1; k < EVENTS.length; k++)
      expect(EVENTS[k].year).toBeGreaterThan(EVENTS[k - 1].year);
    expect(EVENTS[0].year).toBe(FIRST);
    expect(EVENTS[EVENTS.length - 1].year).toBeLessThanOrEqual(LAST);
  });

  it("finds the newest event", () => {
    expect(eventIn(1924).year).toBe(1923);
    expect(eventIn(1925).year).toBe(1925);
  });

  it("grows Andromeda's distance and shrinks the Hubble constant", () => {
    expect(andromedaThen(1920)).toBe(0);
    expect(andromedaThen(1930)).toBeLessThan(andromedaThen(1960));
    expect(hubbleThen(1920)).toBe("");
    expect(hubbleThen(1930)).toBe("500");
    expect(leavittOut(1920)).toMatch(/sky i Melkeveien|cloud in the Milky Way/);
  });

  it("lands under history", () => {
    expect(leavittHtml(1923)).toContain("data-leavitt");
    expect(galaxyGroupOf("Leavitt og Hubble")).toBe("history");
  });
});
