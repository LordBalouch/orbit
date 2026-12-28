import { MASS, blackHoleMass, horizonOf, massText, quantumMass } from "./mass.ts";
import { massSentence } from "./mass-chart.ts";
import { layOut } from "./things.ts";

const things = layOut(false);
const byKey = (key: string) => things.find((t) => t.key === key) as (typeof things)[number];
const nb = (x: string) => x.replace(/\s/g, " ");

test("every thing has a mass but those without one of their own", () => {
  const without = things.filter((t) => MASS[t.key] === undefined).map((t) => t.key);
  expect(without.sort()).toEqual(
    ["dna", "everest", "galdhopiggen", "hair", "norway", "pitch", "string"].sort(),
  );
});

test("the Earth squeezed into a black hole is under two centimetres", () => {
  expect(horizonOf(5.972e24)).toBeCloseTo(0.0177, 3);
  expect(nb(massSentence(byKey("earth")))).toMatch(/1,77\d* cm på tvers/);
});

test("the two lines meet near the Planck length", () => {
  // Where black-hole mass equals quantum mass: d² = 4Għ/c³, about twice the Planck length.
  const d = Math.sqrt((4 * 6.674e-11 * 1.0546e-34) / 299792458 ** 3);
  expect(blackHoleMass(d) / quantumMass(d)).toBeCloseTo(1, 6);
  expect(d / 1.616e-35).toBeCloseTo(2, 1);
});

test("masses read in kg, tonnes and Suns", () => {
  expect(massText(70)).toBe("70 kg");
  expect(nb(massText(1.5e5))).toBe("150 tonn");
  expect(massText(5.972e24)).toBe("6 · 10²⁴ kg");
  expect(massText(1.989e30)).toMatch(/\(1 sol\)$/);
});
