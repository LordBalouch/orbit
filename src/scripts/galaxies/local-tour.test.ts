import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { STOPS, localHtml, localOut } from "./local-tour.ts";

const nearby: { catalogue: string }[] = JSON.parse(
  readFileSync("public/data/galaxies/nearby.json", "utf8"),
);

describe("The Local Group in one flight", () => {
  it("finds every stop in the data", () => {
    const missing = STOPS.filter(
      (s) => s.catalogue !== null && !nearby.some((g) => g.catalogue === s.catalogue),
    );
    expect(missing).toEqual([]);
  });

  it("ends with the whole group from far out", () => {
    const last = STOPS[STOPS.length - 1];
    expect(last.catalogue).toBeNull();
    expect(last.distance).toBeGreaterThan(1);
  });

  it("writes the stops and lands among what you see", () => {
    expect(localOut(-1)).toMatch(/spill|play/);
    expect(localOut(0)).toContain(`1/${STOPS.length}`);
    expect(localHtml(-1, false)).toContain("local-play");
    expect(galaxyGroupOf("Lokalgruppen på én flytur")).toBe("see");
  });
});
