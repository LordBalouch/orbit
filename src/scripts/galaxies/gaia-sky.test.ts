import { describe, expect, it } from "vitest";
import { MAP_COUNT, gaiaHtml, gaiaOut } from "./gaia-sky.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("the Gaia sky", () => {
  it("has four maps stored with the site", () => {
    expect(MAP_COUNT).toBe(4);
    expect(gaiaOut(2)).toContain("img/galaxies/gaia-dust.jpg");
  });

  it("credits ESA with the licence", () => {
    expect(gaiaHtml(0)).toContain("ESA/Gaia/DPAC");
    expect(gaiaHtml(0)).toContain("CC BY-SA 3.0 IGO");
  });

  it("sits under See", () => {
    expect(galaxyGroupOf("Gaia-himmelen")).toBe("see");
  });
});
