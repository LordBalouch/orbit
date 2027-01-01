import { describe, expect, it } from "vitest";
import { LIGHT_SPEED_KMS } from "../cosmos/cosmology.ts";
import { AU_KM } from "./ladder.ts";
import {
  SYNODIC_DAYS,
  delaySeconds,
  distanceAu,
  elongationDeg,
  huygensKms,
  speedFrom,
  visible,
} from "./romer.ts";

describe("Rømer and Io", () => {
  it("has Jupiter nearest at opposition and furthest behind the Sun", () => {
    expect(SYNODIC_DAYS).toBeCloseTo(398.9, 0);
    expect(distanceAu(0)).toBeCloseTo(4.2, 1);
    expect(distanceAu(SYNODIC_DAYS / 2)).toBeCloseTo(6.2, 1);
    expect(elongationDeg(0)).toBeCloseTo(180, 0);
    expect(visible(0)).toBe(true);
    expect(visible(SYNODIC_DAYS / 2)).toBe(false);
  });

  it("makes Io about 16.6 minutes late across the Earth's orbit", () => {
    expect(delaySeconds(0)).toBe(0);
    expect(delaySeconds(SYNODIC_DAYS / 2) / 60).toBeCloseTo(16.6, 1);
  });

  it("gives back the speed of light, and Huygens's 210,000 km/s", () => {
    const days = 120;
    const extra = (distanceAu(days) - distanceAu(0)) * AU_KM;
    expect(speedFrom(extra, delaySeconds(days))).toBeCloseTo(LIGHT_SPEED_KMS, 3);
    expect(huygensKms()).toBeGreaterThan(205000);
    expect(huygensKms()).toBeLessThan(215000);
  });
});
