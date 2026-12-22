/* The layers: from the outside in, and drawn thick enough to see. */

import { drawnRadii, interiorHtml, layersOf } from "./interior.ts";

test("every world's layers run from the surface inwards", () => {
  for (const w of [
    "Sun",
    "Mercury",
    "Venus",
    "Earth",
    "Moon",
    "Mars",
    "Ceres",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
    "Io",
    "Europa",
    "Ganymede",
    "Callisto",
    "Enceladus",
    "Titan",
    "Pluto",
  ]) {
    const l = layersOf(w)!;
    expect(l.length).toBeGreaterThan(1);
    for (let i = 1; i < l.length; i++) expect(l[i][0]).toBeLessThan(l[i - 1][0]);
  }
});

test("a thin crust is drawn thicker, the rest to scale", () => {
  const r = drawnRadii(layersOf("Earth")!);
  expect(r[0]).toBe(1);
  expect(r[1]).toBeCloseTo(0.96, 6);
  expect(r[3]).toBeCloseTo(3480 / 6371, 6);
});

test("the section", () => {
  const html = interiorHtml("Earth");
  expect(html).toContain("Fast indre kjerne");
  expect(html).toContain("35–660 km ned");
  expect(html).toMatch(/radius 1\s221 km/);
  expect(html).toContain("tegnet tykkere");
  expect(interiorHtml("Phobos")).toBe("");
});
