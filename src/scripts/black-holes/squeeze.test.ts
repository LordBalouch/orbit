import { expect, test } from "vitest";
import {
  evaporation,
  hawkingTemperature,
  radiusOf,
  squeezeMass,
  squeezeOut,
  squeezeSlider,
} from "./squeeze.ts";

test("the Earth becomes a hole under two centimetres across, the Sun three kilometres in radius", () => {
  expect(2 * radiusOf(5.97e24)).toBeCloseTo(0.0177, 3);
  expect(radiusOf(1.989e30) / 1000).toBeCloseTo(2.95, 1);
});

test("the Sun's hole is 60 nanokelvin and lasts 10^67 years", () => {
  expect(hawkingTemperature(1.989e30)).toBeCloseTo(6.17e-8, 9);
  expect(Math.log10(evaporation(1.989e30))).toBeCloseTo(67.3, 1);
});

test("a hole of about 10^11 kg evaporates in about the age of the universe", () => {
  expect(Math.log10(evaporation(1.7e11))).toBeCloseTo(10.1, 0);
});

test("the Moon's hole is colder than the background radiation and grows", () => {
  expect(squeezeOut(7.35e22)).toMatch(/vokser|grows/);
  expect(squeezeOut(70)).toMatch(/med en gang|at once/);
});

test("the slider runs from 1 to 10^40 kg", () => {
  expect(squeezeMass(0)).toBe(1);
  expect(Math.log10(squeezeMass(1000))).toBeCloseTo(40);
  expect(Math.log10(squeezeMass(squeezeSlider(5.97e24)))).toBeCloseTo(24.8, 1);
});
