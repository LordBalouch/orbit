import { describe, expect, it } from "vitest";
import { galaxyGroupOf } from "./groups.ts";
import {
  MAKERS,
  UNIVERSE_PER_SECOND,
  starbirthCount,
  starbirthHtml,
  starbirthOut,
} from "./starbirth.ts";

describe("Star birth now", () => {
  it("makes around ten thousand stars a second in the universe", () => {
    expect(UNIVERSE_PER_SECOND).toBeGreaterThan(8000);
    expect(UNIVERSE_PER_SECOND).toBeLessThan(15000);
  });

  it("counts up", () => {
    expect(starbirthCount(0)).toBe("0");
    expect(starbirthCount(1)).toMatch(/11\s?5\d\d/);
  });

  it("gives the Milky Way a new star about every 111 days", () => {
    expect(starbirthOut(0)).toMatch(/hver 111\. dag|every 111 days/);
  });

  it("has the starburst outpace the Milky Way", () => {
    const m82 = MAKERS.find((m) => m.name[1].includes("M82"));
    expect(m82?.sfr).toBeGreaterThan(MAKERS[0].sfr * 5);
  });

  it("lands under facts", () => {
    expect(starbirthHtml(0)).toContain("data-starbirth-count");
    expect(galaxyGroupOf("Stjernefødsel nå")).toBe("facts");
  });
});
