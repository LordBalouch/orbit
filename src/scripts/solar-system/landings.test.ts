import { LANDINGS, distanceKm, local } from "./landings.ts";

test("the landings are complete and in order", () => {
  expect(LANDINGS.length).toBeGreaterThanOrEqual(20);
  expect(new Set(LANDINGS.map((s) => s.id)).size).toBe(LANDINGS.length);
  const dates = LANDINGS.map((s) => s.date);
  expect(dates).toEqual([...dates].sort());
  for (const s of LANDINGS) {
    expect(Math.abs(s.lat)).toBeLessThanOrEqual(90);
    expect(Math.abs(s.lon)).toBeLessThanOrEqual(180);
    for (const text of [s.who, s.place, s.text]) expect(text.every(Boolean)).toBe(true);
  }
  // Six Apollo landings, twelve people on the surface.
  const crew = LANDINGS.filter((s) => s.kind === "crew").map((s) => s.name);
  expect(crew).toEqual([11, 12, 14, 15, 16, 17].map((n) => `Apollo ${n}`));
  // The far side: only Chang'e 4 and 6 have landed there (longitude beyond ±90°).
  const far = LANDINGS.filter((s) => Math.abs(s.lon) > 90).map((s) => s.id);
  expect(far.sort()).toEqual(["change-4", "change-6"]);
});

const closeTo = (a: number[], b: number[]) => a.forEach((x, k) => expect(x).toBeCloseTo(b[k], 12));

test("points and distances on the globe", () => {
  // Longitude 0 (facing Earth) on x, north on y, east on -z: as the globes on level 2 are built.
  closeTo(local(0, 0), [1, 0, 0]);
  closeTo(local(90, 0), [0, 1, 0]);
  closeTo(local(0, 90), [0, 0, -1]);
  const a = LANDINGS.find((l) => l.id === "apollo-11")!;
  const b = LANDINGS.find((l) => l.id === "apollo-12")!;
  const rad = Math.PI / 180;
  const hav =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  const d = distanceKm(a, b);
  expect(d).toBeCloseTo(2 * 1737.4 * Math.asin(Math.sqrt(hav)), 6);
  // Apollo 11 to Apollo 12: about 1,450 km.
  expect(d).toBeGreaterThan(1400);
  expect(d).toBeLessThan(1500);
});

test("the landings on Mars", async () => {
  const { MARS_LANDINGS, SITES, onMars, MARS_RADIUS_KM } = await import("./landings.ts");
  expect(MARS_LANDINGS.length).toBe(11);
  const dates = MARS_LANDINGS.map((s) => s.date);
  expect(dates).toEqual([...dates].sort());
  expect(new Set(SITES.map((s) => s.id)).size).toBe(SITES.length);
  expect(onMars(LANDINGS.length - 1)).toBe(false);
  expect(onMars(LANDINGS.length)).toBe(true);
  // Curiosity in Gale crater and InSight in Elysium Planitia are about 600 km apart.
  const at = (id: string) => MARS_LANDINGS.find((l) => l.id === id)!;
  const d = distanceKm(at("curiosity"), at("insight"), MARS_RADIUS_KM);
  expect(d).toBeGreaterThan(500);
  expect(d).toBeLessThan(700);
  expect(MARS_LANDINGS.filter((l) => l.rover).map((l) => l.id)).toEqual([
    "curiosity",
    "perseverance",
  ]);
});
