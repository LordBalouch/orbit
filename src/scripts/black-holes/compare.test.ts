import { expect, test } from "vitest";
import { compareHtml, compareView, ringAu } from "./compare.ts";

test("Sgr A*'s ring fits inside Mercury's orbit, M87*'s swallows the Solar System", () => {
  expect(ringAu(4.3e6)).toBeLessThan(2 * 0.387);
  expect(ringAu(6.5e9)).toBeGreaterThan(2 * 39.5);
});

test("both views draw both holes", () => {
  expect(compareView("sky").match(/cmp-shadow/g)?.length).toBe(2);
  expect(compareView("true")).toMatch(/Pluto/);
  expect(compareHtml("true")).toMatch(/data-view="true" aria-pressed="true"/);
});
