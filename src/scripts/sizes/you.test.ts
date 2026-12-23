import { expect, test } from "vitest";
import { countText, heightOf, inYou, powerText, walkText } from "./you.ts";

test("the height stays human", () => {
  expect(heightOf(10)).toBe(40);
  expect(heightOf(400)).toBe(260);
  expect(heightOf(Number.NaN)).toBe(175);
  expect(heightOf(181.4)).toBe(181);
});

test("things are measured in you", () => {
  expect(inYou(0.1, 175)).toContain("17,5");
  expect(inYou(1.75, 175)).toContain("like stor");
  expect(inYou(12_742_000, 175)).toContain("7,3 millioner");
  expect(countText(5e26)).toBe("5·10<sup>26</sup>");
});

test("walking across", () => {
  expect(walkText(109)).toBe("78 sekunder");
  expect(walkText(12_742_000)).toBe("106 dager");
  expect(walkText(1.39e9)).toBe("31,7 år");
  expect(walkText(8.8e26)).toContain("ganger universets alder");
});

test("powers of ten", () => {
  expect(powerText(1.75)).toBe("10<sup>0</sup> m");
  expect(powerText(1000)).toBe("10<sup>3</sup> m");
  expect(powerText(0.1)).toBe("10<sup>-1</sup> m");
});
