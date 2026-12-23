import { expect, test } from "vitest";
import { PLACES, addressHtml, sizeText } from "./address.ts";

test("each place is bigger than the one inside it", () => {
  for (let k = 1; k < PLACES.length; k++) expect(PLACES[k].ly).toBeGreaterThan(PLACES[k - 1].ly);
});

test("sizes in words", () => {
  expect(sizeText(PLACES[0].ly)).toMatch(/km/);
  expect(sizeText(PLACES[1].ly)).toMatch(/lystimer|light hours/);
  expect(sizeText(5.2e8)).toMatch(/520 millioner|520 million/);
});

test("every place but this one has a way to see it", () => {
  const html = addressHtml();
  expect(html.match(/data-act="address"/g)?.length).toBe(PLACES.length - 1);
});
