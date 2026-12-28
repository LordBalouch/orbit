import { cleanName, sizeOk } from "./own.ts";
import { layOut } from "./things.ts";

test("names lose markup and stay short", () => {
  expect(cleanName('  <b>Huset  "mitt"</b> & hytta ')).toBe("bHuset mitt/b hytta");
  expect(cleanName("x".repeat(60))).toHaveLength(40);
});

test("sizes must fit in the row", () => {
  expect(sizeOk(12)).toBe(true);
  expect(sizeOk(1e-12)).toBe(false);
  expect(sizeOk(1e30)).toBe(false);
  expect(sizeOk(Number.NaN)).toBe(false);
});

test("your own things take their place in the row", () => {
  const things = layOut(false, [{ name: "Huset mitt", size: 12 }]);
  const i = things.findIndex((t) => t.key === "own-0");
  expect(things[i].kind).toBe("own");
  expect(things[i - 1].size).toBeLessThanOrEqual(12);
  expect(things[i + 1].size).toBeGreaterThanOrEqual(12);
});
