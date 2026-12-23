import { expect, test } from "vitest";
import { ownMass, ownOut, ownSlider, remnant } from "./own-merger.ts";

test("two equal black holes radiate about 4.8 % and leave a hole spinning at 0.69", () => {
  const r = remnant(30, 30);
  expect(r.dm / 60).toBeCloseTo(0.048, 3);
  expect(r.chi).toBeCloseTo(0.69, 2);
  expect(r.mf + r.dm).toBeCloseTo(60);
});

test("GW150914: 36 and 29 give about 62 solar masses and three in waves", () => {
  const r = remnant(36, 29);
  expect(r.mf).toBeCloseTo(62, 0);
  expect(r.dm).toBeCloseTo(3.1, 0);
});

test("a very unequal pair radiates far less", () => {
  expect(remnant(100, 1).dm / 101).toBeLessThan(0.01);
});

test("too heavy for LIGO, and neutron stars torn apart", () => {
  expect(ownOut(5000, 5000)).toMatch(/LISA/);
  expect(ownOut(200, 200)).toMatch(/ringingen|ringing/);
  expect(ownOut(1.4, 1.4)).toMatch(/revet i stykker|torn apart/);
  expect(ownOut(1.4, 1.4)).toMatch(/minutter|minutes/);
});

test("the slider runs from 1 to 10 000 solar masses", () => {
  expect(ownMass(0)).toBeCloseTo(1);
  expect(ownMass(1000)).toBeCloseTo(10000);
  expect(ownMass(ownSlider(36))).toBeCloseTo(36, 0);
});
