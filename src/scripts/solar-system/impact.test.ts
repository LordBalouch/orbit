import { KT, blastRadius, impact, overpressure } from "./impact.ts";

test("impacts we know", () => {
  // Chelyabinsk 2013: about half a megatonne, burst some 27–30 km up.
  const chelyabinsk = impact({ L0: 19, rho: 3300, v0: 19160, angle: 18 });
  expect(chelyabinsk.mt).toBeGreaterThan(0.3);
  expect(chelyabinsk.mt).toBeLessThan(0.7);
  expect(chelyabinsk.airburst).toBeGreaterThan(20000);
  expect(chelyabinsk.airburst).toBeLessThan(40000);
  // Tunguska 1908: burst 5–10 km up.
  const tunguska = impact({ L0: 60, rho: 2000, v0: 15000, angle: 45 });
  expect(tunguska.airburst).toBeGreaterThan(3000);
  expect(tunguska.airburst).toBeLessThan(12000);
  // Meteor Crater, Arizona: an iron of about 50 m; the crater is 1.2 km.
  const meteor = impact({ L0: 50, rho: 7800, v0: 12800, angle: 45 });
  expect(meteor.airburst).toBeUndefined();
  expect(meteor.crater).toBeGreaterThan(900);
  expect(meteor.crater).toBeLessThan(1800);
  // Chicxulub: a complex crater of 100–200 km, and once in a hundred million years or so.
  const chicxulub = impact({ L0: 10000, rho: 2600, v0: 20000, angle: 45 });
  expect(chicxulub.craterSimple).toBe(false);
  expect(chicxulub.crater).toBeGreaterThan(80e3);
  expect(chicxulub.crater).toBeLessThan(250e3);
  expect(chicxulub.every).toBeGreaterThan(3e7);
  expect(chicxulub.every).toBeLessThan(1e9);
});

test("the blast", () => {
  // The reference point of the scaling: a 1 kt surface burst gives 75 kPa at 290 m.
  expect(overpressure(290, KT)).toBeCloseTo(75000, 6);
  // Lower pressure reaches further; a burst high enough leaves the ground below it.
  const E = 1e6 * KT;
  const r1 = blastRadius(34470, E);
  const r2 = blastRadius(6895, E);
  expect(r1).toBeGreaterThan(0);
  expect(r2).toBeGreaterThan(r1);
  expect(blastRadius(34470, E, 1e5)).toBe(0);
});
