import { expect, test } from "vitest";
import { AU_KM, echoKm, echoSeconds } from "./ladder.ts";
import { VENUS_NEAREST_KM, auFromVenus } from "./radar.ts";

test("the echo from Venus at its nearest gives the distance to the Sun", () => {
  const seconds = echoSeconds(VENUS_NEAREST_KM);
  expect(seconds).toBeGreaterThan(270); // about 4.6 minutes out and back
  expect(seconds).toBeLessThan(280);
  expect(auFromVenus(echoKm(seconds))).toBeCloseTo(AU_KM, -2);
  // A tenth of a second late puts the Sun about 54,000 km too far.
  expect(auFromVenus(echoKm(seconds + 0.1)) - AU_KM).toBeCloseTo(54_200, -3);
});
