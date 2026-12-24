import { describe, expect, it } from "vitest";
import {
  centreHtml,
  centreOut,
  highestAltitude,
  planeDeclination,
  planeShare,
} from "./centre-north.ts";
import { galaxyGroupOf } from "./groups.ts";

describe("the centre seen from Norway", () => {
  it("puts the centre at declination −29° and the anticentre at +29°", () => {
    expect(planeDeclination(0)).toBeCloseTo(-28.9, 0);
    expect(planeDeclination(180)).toBeCloseTo(28.9, 0);
  });

  it("lifts the centre about 1° over Oslo and never over Tromsø", () => {
    expect(highestAltitude(59.9, planeDeclination(0))).toBeCloseTo(1.2, 0);
    expect(highestAltitude(69.6, planeDeclination(0))).toBeLessThan(0);
    expect(centreOut(69.6)).toContain("kommer aldri opp");
  });

  it("sees almost the whole band from the tropics and less of it from the north", () => {
    expect(planeShare(0)).toBe(1);
    expect(planeShare(70)).toBeLessThan(planeShare(58));
  });

  it("sits under See", () => {
    expect(centreHtml(59.9)).toContain("data-centre-lat");
    expect(galaxyGroupOf("Sentrum sett fra Norge")).toBe("see");
  });
});
