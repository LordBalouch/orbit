import { emptyText, squeezedSize, volumeText } from "./volume.ts";
import { layOut } from "./things.ts";

const things = layOut(false);
const byKey = (key: string) => things.find((t) => t.key === key) as (typeof things)[number];
const nb = (x: string) => x.replace(/\s/g, " ");

test("volume goes with the cube: 1.3 million Earths fit in the Sun", () => {
  expect(nb(volumeText(byKey("sun"), things))).toBe("Volum: plass til 1,3 millioner jorder inni.");
  expect(nb(volumeText(byKey("moon"), things))).toBe("Volum: Jorda har plass til 49,3 av den.");
  expect(volumeText(byKey("person"), things)).toBe("");
  expect(volumeText(byKey("milky-way"), things)).toBe("");
});

test("without the space in its atoms, the Earth would be a few hundred metres across", () => {
  expect(squeezedSize(5.972e24)).toBeGreaterThan(350);
  expect(squeezedSize(5.972e24)).toBeLessThan(390);
  expect(nb(emptyText(byKey("earth")))).toMatch(
    /^Uten tomrommet i atomene ville den vært 3\d\d(,\d)? m på tvers\.$/,
  );
  expect(emptyText(byKey("sun"))).toMatch(/som en nøytronstjerne/);
  expect(emptyText(byKey("person"))).toMatch(/sukkerbit/);
  expect(emptyText(byKey("sgr-a"))).toBe("");
});
