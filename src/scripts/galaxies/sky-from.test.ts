import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { seen, skyFromHtml, skyFromOut } from "./sky-from.ts";

describe("The sky from Andromeda", () => {
  it("shows Andromeda from here at about 3 and several full Moons wide", () => {
    const a = seen(43.45, -21.5, 0.77);
    expect(a.mag).toBeGreaterThan(2.5);
    expect(a.mag).toBeLessThan(4);
    expect(a.deg / 0.52).toBeGreaterThan(5);
  });

  it("shows the Milky Way from Andromeda as faint as Andromeda from here", () => {
    const mw = seen(30.7, -20.9, 0.77);
    expect(mw.mag).toBeGreaterThan(3.4);
    expect(mw.mag).toBeLessThan(4.2);
  });

  it("writes the table and lands among what you see", () => {
    const out = skyFromOut([
      { name: ["Melkeveien", "The Milky Way"], mpc: 0, deg: 0, mag: 0 },
      { name: ["Andromeda", "Andromeda"], mpc: 0.77, deg: 3.2, mag: 3.4 },
    ]);
    expect(out).toMatch(/rundt deg|all round you/);
    expect(out).toMatch(/fullmånen|full Moon/);
    expect(skyFromHtml(0, [])).toContain("sky-from");
    expect(galaxyGroupOf("Himmelen fra Andromeda")).toBe("see");
  });
});
