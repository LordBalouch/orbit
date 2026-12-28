import {
  CENTRES,
  HALF_ROUND_KM,
  groundKm,
  project,
  reachText,
  unproject,
  viewHalfKm,
} from "./over-map.ts";
import { layOut } from "./things.ts";

const oslo = CENTRES[0];
const nb = (x: string) => x.replace(/\s/g, " ");

test("the map keeps distances from the centre true", () => {
  // Oslo to Bergen is about 305 km along the ground.
  const bergen = CENTRES[1];
  expect(groundKm(oslo, bergen)).toBeGreaterThan(295);
  expect(groundKm(oslo, bergen)).toBeLessThan(315);
  const p = project(oslo, 18.96, 69.65) as [number, number];
  const [lon, lat] = unproject(oslo, p[0], p[1]);
  expect(lon).toBeCloseTo(18.96, 4);
  expect(lat).toBeCloseTo(69.65, 4);
});

test("the sentence names the farthest city inside, or the nearest outside", () => {
  expect(nb(reachText(oslo, 470))).toMatch(
    /forbi (Kristiansand|Lillehammer|Stockholm|Bergen|Stavanger|Trondheim|Ålesund|København)/,
  );
  expect(nb(reachText(oslo, 12))).toMatch(/ikke helt til Lillehammer/);
  expect(reachText(oslo, HALF_ROUND_KM + 1)).toMatch(/hele jordkloden/);
});

test("the view leaves room round the thing", () => {
  expect(viewHalfKm(5)).toBe(150);
  expect(viewHalfKm(470)).toBe(1000);
  expect(viewHalfKm(6371)).toBeCloseTo(8600.85);
});

test("every thing has a six-digit colour, so the map can add transparency", () => {
  const bad = layOut(false)
    .filter((t) => !/^#[0-9a-f]{6}$/i.test(t.color))
    .map((t) => t.key);
  expect(bad).toEqual([]);
});
