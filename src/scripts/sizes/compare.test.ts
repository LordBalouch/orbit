import { compareLabel, compareSentence, nearestStick, ratioText, yardsticks } from "./compare.ts";
import { layOut } from "./things.ts";

const things = layOut(false);
const sticks = yardsticks(things, 175);
const byKey = (key: string) => things.find((t) => t.key === key) as (typeof things)[number];
const stick = (key: string) => sticks.find((s) => s.key === key) as (typeof sticks)[number];
const nb = (x: string) => x.replace(/\s/g, " ");

test("ratios read as words up to billions, then as powers of ten", () => {
  expect(ratioText(3.66)).toBe("3,7");
  expect(ratioText(109.2)).toBe("109");
  expect(nb(ratioText(63100))).toBe("63 100");
  expect(ratioText(1.2e7)).toBe("12 millioner");
  expect(ratioText(3.4e26)).toBe("3,4 · 10²⁶");
  expect(ratioText(1e30)).toBe("10³⁰");
});

test("things are measured in the yardstick nearest in size", () => {
  expect(nearestStick(byKey("moon"), sticks).key).toBe("earth");
  expect(nearestStick(byKey("betelgeuse"), sticks).key).toBe("sun");
  expect(nearestStick(byKey("earth"), sticks).key).not.toBe("earth");
  expect(nearestStick(byKey("person"), sticks).key).toBe("you");
});

test("labels and sentences say bigger, smaller or about the same", () => {
  expect(compareLabel(byKey("sun"), stick("earth"))).toBe("109 × Jorda");
  expect(compareLabel(byKey("moon"), stick("earth"))).toBe("Jorda ÷ 3,7");
  expect(compareLabel(byKey("person"), stick("you"))).toBe("≈ deg");
  expect(compareLabel(byKey("earth"), stick("earth"))).toBe("");
  expect(compareLabel(byKey("electron"), stick("proton"))).toBe("");
  expect(compareSentence(byKey("moon"), stick("earth"))).toBe("Jorda er 3,7 ganger så stor.");
  expect(compareSentence(byKey("sun"), stick("earth"))).toBe("109 ganger så stor som Jorda.");
});
