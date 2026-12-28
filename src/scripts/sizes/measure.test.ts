import { howText, lightText } from "./measure.ts";
import { layOut } from "./things.ts";

test("every thing says how its size is known", () => {
  const missing = layOut(false)
    .filter((thing) => !/^<b>.+\.<\/b> ./.test(howText(thing.key)))
    .map((thing) => thing.key);
  expect(missing).toEqual([]);
});

test("light crossing times use the fitting unit", () => {
  expect(lightText(1.616e-35)).toBe("5,4·10<sup>-44</sup> sekunder");
  expect(lightText(1.75)).toBe("5,8 nanosekunder");
  expect(lightText(12742000)).toBe("42,5 millisekunder");
  expect(lightText(1.3914e9)).toBe("4,6 sekunder");
  expect(lightText(2 * 1.495978707e11)).toBe("16,6 minutter");
  expect(lightText(100000 * 9.4607e15).replace(/\s/g, " ")).toBe("100 000 år");
  expect(lightText(9.3e10 * 9.4607e15)).toMatch(/^93 milliarder år, lenger/);
});
