import { LEGACY_THING_KEYS, horizonDiameter, layOut, sizeText, zoomRange } from "./things.ts";

const things = layOut(false);
const zoom = zoomRange(things);

test("the things come smallest first, each clear of the one before", () => {
  things.slice(1).forEach((thing, i) => {
    const before = things[i];
    expect(thing.size).toBeGreaterThanOrEqual(before.size);
    expect(thing.left).toBeGreaterThanOrEqual(before.left + before.size);
  });
  expect(things[0].key).toBe("debris");
  expect(things[things.length - 1].key).toBe("universe");
  expect(new Set(things.map((t) => t.key)).size).toBe(things.length);
});

test("the zoom climbs from a person to the universe", () => {
  const levels = things.map((_, i) => zoom.focusOn(i));
  expect(levels).toEqual([...levels].sort((a, b) => a - b));
  expect(zoom.max - zoom.min).toBeGreaterThan(26);
  expect(levels[levels.length - 1]).toBe(zoom.max);
});

test("both languages name the same things", () => {
  const english = layOut(true);
  expect(english.map((t) => t.key)).toEqual(things.map((t) => t.key));
  for (const thing of [...things, ...english]) expect(thing.name && thing.text).toBeTruthy();
  const keys = new Set(things.map((t) => t.key));
  for (const key of Object.values(LEGACY_THING_KEYS)) expect(keys).toContain(key);
});

test("sizes read well, and the horizons are right", () => {
  expect(horizonDiameter(4.3e6) / 1e9).toBeCloseTo(25.4, 0); // Sagittarius A*, 18 times the Sun
  expect(sizeText(0.1)).toBe("10 cm");
  expect(sizeText(1.75)).toBe("1,75 m");
  expect(sizeText(6779000).replace(/\s/g, " ")).toBe("6 779 km");
  expect(sizeText(60 * 1.495978707e11)).toBe("60 AU");
});
