import { expect, test } from "vitest";
import { angleArcsec, fourDistances, smallestAt } from "./four.ts";

test("one galaxy, four distances", () => {
  const near = fourDistances(0.01); // close by they all agree
  expect(near.brightness / near.size).toBeCloseTo(1.0201, 3);
  const far = fourDistances(1);
  expect(far.light).toBeLessThan(far.now); // the light travelled less than the distance now
  expect(far.brightness).toBeCloseTo(far.now * 2);
  expect(far.size).toBeCloseTo(far.now / 2);
  expect(far.now / 1e9).toBeGreaterThan(10); // about 11 billion light years
  expect(far.now / 1e9).toBeLessThan(12);
});

test("things look smallest near z = 1.6, and larger again beyond", () => {
  const turn = smallestAt();
  expect(turn).toBeGreaterThan(1.4);
  expect(turn).toBeLessThan(1.8);
  expect(angleArcsec(1e5, 10)).toBeGreaterThan(angleArcsec(1e5, turn));
});
