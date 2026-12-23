import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { activeHtml, activeOut, angleOf, kindAt } from "./active.ts";

describe("Active galaxies", () => {
  it("names what we see by the angle", () => {
    expect(kindAt(3).name[1]).toBe("Blazar");
    expect(kindAt(30).name[1]).toMatch(/Quasar/);
    expect(kindAt(80).name[1]).toMatch(/Radio galaxy/);
    expect(kindAt(90).name[1]).toMatch(/Radio galaxy/);
  });

  it("maps the slider to 0–90 degrees", () => {
    expect(angleOf(0)).toBe(0);
    expect(angleOf(1000)).toBe(90);
  });

  it("writes the box and lands under facts", () => {
    expect(activeOut(5)).toMatch(/Blasar|Blazar/);
    expect(activeHtml(30, "")).toContain("data-active");
    expect(galaxyGroupOf("Aktive galakser")).toBe("facts");
  });
});
