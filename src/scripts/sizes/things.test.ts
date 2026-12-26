import {
  LEGACY_THING_KEYS,
  gridStep,
  horizonDiameter,
  layOut,
  sizeLabel,
  sizeText,
  zoomRange,
} from "./things.ts";

const things = layOut(false);
const zoom = zoomRange(things);

test("the things come smallest first, each clear of the one before", () => {
  things.slice(1).forEach((thing, i) => {
    const before = things[i];
    expect(thing.size).toBeGreaterThanOrEqual(before.size);
    expect(thing.left).toBeGreaterThanOrEqual(before.left + before.size);
  });
  expect(things[0].key).toBe("planck");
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

test("the graph paper's squares are round lengths, 24 px or more across", () => {
  for (let z = -1; z < 27; z += 0.05) {
    const pxPerMetre = 1500 / 10 ** z;
    const step = gridStep(pxPerMetre);
    expect(step.minorPx).toBeGreaterThanOrEqual(24);
    expect(step.minorPx).toBeLessThan(400);
    expect(step.metres * pxPerMetre).toBeGreaterThanOrEqual(45);
  }
  expect(sizeText(gridStep(1500 / 1e7).metres).replace(/\s/g, " ")).toBe("1 000 km");
  expect(sizeText(gridStep(6e-8).metres)).toBe("1 million km");
  expect(sizeText(gridStep(1500 / 1e21).metres).replace(/\s/g, " ")).toBe("10 000 lysår");
});

const nb = (x: string) => x.replace(/\s/g, " ");
const byKey = (key: string) => things.find((t) => t.key === key) as (typeof things)[number];

test("the smallest sizes get units of their own, and limits a sign", () => {
  expect(sizeText(1.616e-35)).toBe("1,6 · 10⁻³⁵ m");
  expect(sizeText(1e-22)).toBe("10⁻²² m");
  expect(sizeText(1.68e-15)).toBe("1,68 fm");
  expect(sizeText(1.06e-10)).toBe("0,106 nm");
  expect(sizeText(7.5e-6)).toBe("7,5 µm");
  expect(sizeText(5e-3)).toBe("5 mm");
  expect(nb(sizeText(1.6e-2))).toBe("1,6 cm");
  expect(sizeLabel(byKey("electron"))).toBe("< 10⁻²² m");
  expect(sizeLabel(byKey("string"))).toBe("~ 10⁻³⁴ m");
  expect(sizeLabel(byKey("proton"))).toBe("1,68 fm");
});
