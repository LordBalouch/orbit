import { expect, test } from "vitest";
import { coming, speedColour } from "./blueshift.ts";

const g = (
  name: string,
  distance: number,
  velocity: number | null,
  velocityHelio: number | null,
) => ({
  name,
  distance,
  velocity,
  velocityHelio,
});

test("blue towards, red away, grey unmeasured", () => {
  const [rb, , bb] = speedColour(-600);
  expect(bb).toBeGreaterThan(rb);
  const [rr, , br] = speedColour(600);
  expect(rr).toBeGreaterThan(br);
  expect(speedColour(null)[0]).toBeLessThan(speedColour(-100)[2]);
});

test("who comes depends on where you stand", () => {
  const list = [
    g("M81", 3.6, 100, -38),
    g("Andromeda", 0.78, -100, -300),
    g("M87", 16, 1100, 1300),
  ];
  expect(coming(list, "sun").map((i) => list[i].name)).toEqual(["Andromeda", "M81"]);
  expect(coming(list, "group").map((i) => list[i].name)).toEqual(["Andromeda"]);
});
