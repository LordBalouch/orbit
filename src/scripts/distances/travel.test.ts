import { expect, test } from "vitest";
import { LANDMARKS, LIGHT_YEAR_KM } from "./ladder.ts";
import { VEHICLES, YEAR_S, travelSeconds } from "./travel.ts";

const speed = (key: string) => VEHICLES.find((v) => v.key === key)?.kms ?? 0;

test("light takes a year per light year and 1.3 seconds to the Moon", () => {
  expect(travelSeconds(LIGHT_YEAR_KM, speed("light")) / YEAR_S).toBeCloseTo(1, 2);
  expect(travelSeconds(384_400, speed("light"))).toBeCloseTo(1.28, 2);
});

test("Voyager 1 would need some 75,000 years to Proxima Centauri", () => {
  const proxima = LANDMARKS.find((l) => l[1][0] === "Proxima Centauri")?.[0] ?? 0;
  expect(travelSeconds(proxima * LIGHT_YEAR_KM, speed("voyager")) / YEAR_S / 1000).toBeCloseTo(
    75,
    -1,
  );
});

test("the vehicles go from slowest to fastest", () => {
  const speeds = VEHICLES.map((v) => v.kms);
  expect([...speeds].sort((a, b) => a - b)).toEqual(speeds);
});
