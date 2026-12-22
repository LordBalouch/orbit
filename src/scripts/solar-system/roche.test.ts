/* The Roche limit. */

import { ICE, ROCK, rocheHtml, rocheLimit, rocheSvg } from "./roche.ts";

test("an icy moon breaks up 2.15 Saturn radii out, inside the outer edge of the rings", () => {
  expect(rocheLimit("Saturn", ICE)).toBeCloseTo(2.15, 2);
  // The A ring ends at 2.27 Saturn radii.
  expect(rocheLimit("Saturn", ICE)).toBeLessThan(2.27);
  expect(rocheLimit("Saturn", ROCK)).toBeLessThan(rocheLimit("Saturn", ICE));
  expect(rocheLimit("Pluto", ICE)).toBeNaN();
});

test("the Moon would break up about 2.9 Earth radii out", () => {
  expect(rocheLimit("Earth", 3344)).toBeCloseTo(2.88, 2);
});

test("inside the limit the moon is drawn in pieces", () => {
  expect(rocheSvg("Mars", 4, 3).match(/class="moon"/g)?.length).toBe(1);
  expect(rocheSvg("Mars", 2, 3).match(/class="bit"/g)?.length).toBe(36);
  expect(rocheHtml("Saturn", "Saturn", 58232)).toContain("Ringene");
  expect(rocheHtml("Pluto", "Pluto", 1188)).toBe("");
});
