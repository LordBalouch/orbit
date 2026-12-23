import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import { motionHtml, towardsCentre } from "./motion.ts";

const nearby: {
  catalogue: string;
  x: number;
  y: number;
  z: number;
  velocityHelio: number | null;
}[] = JSON.parse(readFileSync("public/data/galaxies/nearby.json", "utf8"));

describe("The Local Group in motion", () => {
  it("has Andromeda coming at about 110 km/s seen from the Milky Way's centre", () => {
    const m31 = nearby.find((g) => g.catalogue === "MESSIER031");
    if (!m31?.velocityHelio) throw new Error("no Andromeda");
    const v = towardsCentre(m31.velocityHelio, [m31.x, m31.y, m31.z]);
    expect(v).toBeGreaterThan(-140);
    expect(v).toBeLessThan(-90);
  });

  it("adds nothing for a galaxy straight towards the centre at rest", () => {
    expect(towardsCentre(0, [1, 0, 0])).toBeCloseTo(11.1, 5);
  });

  it("writes the box and lands among what you see", () => {
    const html = motionHtml(
      [
        { name: "A", v: -100, mpc: 0.7 },
        { name: "B", v: 50, mpc: 1 },
      ],
      false,
    );
    expect(html).toContain('data-act="motion"');
    expect(html).toMatch(/1 av 2|1 of 2/);
    expect(galaxyGroupOf("Lokalgruppen i bevegelse")).toBe("see");
  });
});
