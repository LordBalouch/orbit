/* The daily copies of EONET and EPIC (pipeline/earth-now.ts). */

import {
  fetchEvents,
  fetchPictures,
  packFireballs,
  trimEvents,
  type EonetEvent,
} from "./earth-now.ts";

const NOW = new Date("2026-12-20T12:00:00Z");

const event = (id: string, category: string, types = ["Point"]): EonetEvent => ({
  id,
  title: `Event ${id}`,
  categories: [{ id: category }],
  sources: [{ url: `https://example.org/${id}` }],
  geometry: types.map((type, k) => ({
    type,
    date: `2026-12-1${k}T00:00:00Z`,
    coordinates: [10.123456, 60.987654],
    magnitudeValue: null,
    magnitudeUnit: null,
  })),
});

test("only the kinds the page shows are kept, and only their points", () => {
  const kept = trimEvents([
    event("a", "wildfires"),
    event("b", "floods"),
    event("c", "severeStorms", ["Point", "Polygon", "Point"]),
    event("d", "volcanoes", ["Polygon"]),
  ]);
  expect(kept.map((e) => e.id)).toEqual(["a", "c"]);
  expect(kept[1].geometry.map((g) => g.type)).toEqual(["Point", "Point"]);
  expect(kept[0].geometry[0].coordinates).toEqual([10.123, 60.988]);
});

test("the events file says when it was fetched", async () => {
  const file = await fetchEvents(
    () => Promise.resolve(JSON.stringify({ events: [event("a", "seaLakeIce")] })),
    NOW,
  );
  expect(file.fetched).toBe("2026-12-20T12:00:00.000Z");
  expect(file.events).toHaveLength(1);
});

test("an empty list of pictures is refused, so the old file stays", async () => {
  await expect(fetchPictures(() => Promise.resolve("[]"), NOW)).rejects.toThrow("EPIC");
});

test("the pictures keep the point they look down on", async () => {
  const row = {
    date: "2026-12-18 00:22:24",
    image: "epic_1b_20261218002713",
    centroid_coordinates: { lat: -28.5, lon: 175.2 },
    dscovr_j2000_position: { x: -39865.4, y: -1211511.6, z: -660146.2 },
    caption: "not kept",
  };
  const file = await fetchPictures(() => Promise.resolve(JSON.stringify([row])), NOW);
  expect(file.pictures).toEqual([
    {
      date: row.date,
      image: row.image,
      centroid_coordinates: { lat: -28.5, lon: 175.2 },
      dscovr_j2000_position: { x: -39865, y: -1211512, z: -660146 },
    },
  ]);
});

test("fireballs get signed degrees, numbers and the time, newest first", () => {
  const list = packFireballs({
    fields: ["date", "energy", "impact-e", "lat", "lat-dir", "lon", "lon-dir", "alt", "vel"],
    data: [
      ["2013-02-15 03:20:26", "37500", "441", "54.8", "N", "61.1", "E", "23.3", "18.6"],
      ["2026-09-15 11:26:13", "2.2", "0.079", "37.6", "S", "161.6", "W", "37.0", null],
      ["2020-01-01 00:00:00", "1", "0.05", null, null, null, null, null, null],
    ],
  });
  expect(list).toEqual([
    [Date.UTC(2026, 8, 15, 11, 26, 13), -37.6, -161.6, 0.079, 37, null],
    [Date.UTC(2013, 1, 15, 3, 20, 26), 54.8, 61.1, 441, 23.3, 18.6],
  ]);
});
