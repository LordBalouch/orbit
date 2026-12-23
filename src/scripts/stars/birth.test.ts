import { expect, test } from "vitest";
import { ageYears, birthInfo, birthOut, parseBirth, travelled } from "./birth.ts";

const now = new Date("2026-12-23T12:00:00Z");

test("a birthday is a real date in the past", () => {
  expect(parseBirth("2000-01-01", now)).not.toBeNull();
  expect(parseBirth("2030-01-01", now)).toBeNull();
  expect(parseBirth("1850-01-01", now)).toBeNull();
  expect(parseBirth("nope", now)).toBeNull();
  expect(ageYears(parseBirth("2000-12-23", now) as Date, now)).toBeCloseTo(26, 1);
});

test("how far you have travelled", () => {
  const { earthKm, sunLy } = travelled(40);
  expect(earthKm / 1e9).toBeCloseTo(37.6, 0);
  expect(sunLy).toBeCloseTo(0.0307, 3);
});

test("the stars that matter", () => {
  const stars = [
    { name: "Sirius", ly: 8.6 },
    { name: "Vega", ly: 25 },
    { name: "Arcturus", ly: 36.7 },
    { name: "Capella", ly: 42.9 },
  ];
  const info = birthInfo(26, stars, [4.2, 8.6, 11, 25, 30]);
  expect(info.inside).toBe(4);
  expect(info.seenAsBorn?.name).toBe("Vega");
  expect(info.next?.name).toBe("Arcturus");
  const out = birthOut(26, info, true);
  expect(out).toContain("Eksempel");
  expect(out).toContain("om 10,7 år");
  expect(out).toContain("26 runder");
});
