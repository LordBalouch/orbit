import { expect, test } from "vitest";
import { fitHubble, hubbleOf, hubbleTime, sliderOfHubble, spread } from "./hubble-law.ts";

const line = (h: number) => [0.5, 2, 4, 6, 8, 12].map((d) => ({ distance: d, velocity: h * d }));

test("a perfect line is found again, and lies on itself", () => {
  const galaxies = line(72);
  expect(fitHubble(galaxies).h).toBeCloseTo(72, 6);
  expect(spread(galaxies, 72)).toBe(0);
});

test("only galaxies from 1 to 10 Mpc count", () => {
  const galaxies = [
    ...line(70),
    { distance: 0.7, velocity: -300 },
    { distance: 15, velocity: 400 },
  ];
  expect(fitHubble(galaxies)).toEqual({ h: 70, n: 4 });
});

test("galaxies without a velocity are left out", () => {
  expect(fitHubble([{ distance: 5, velocity: null }]).n).toBe(0);
});

test("1/H: 67.4 km/s per Mpc gives about 14.5 billion years, Hubble's 500 about 2", () => {
  expect(hubbleTime(67.4)).toBeCloseTo(14.5, 1);
  expect(hubbleTime(500)).toBeCloseTo(1.96, 2);
});

test("the slider runs from 30 to 600 and back", () => {
  expect(hubbleOf(0)).toBeCloseTo(30);
  expect(hubbleOf(1000)).toBeCloseTo(600);
  expect(hubbleOf(sliderOfHubble(73))).toBeCloseTo(73, 0);
});
