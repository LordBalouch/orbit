import { joinSteps, packCoast, parseSteps, thin } from "./plates.ts";
import { unpackRing } from "../src/scripts/earth/plates.ts";

const line = (n: number, pair: string, x0: number, x1: number, cls: string) =>
  `${String(n).padStart(4)} ${pair}   ${x0.toFixed(3)} -54.000   ${x1.toFixed(3)} -54.000  32.1  53  13.2  48    1.2   13.1  -1584   2  ${cls}\r`;

test("the steps are read and joined into lines", () => {
  const rows = [];
  for (let k = 0; k < 5000; k++) rows.push(line(k + 1, ":AF-AN", k * 0.01, (k + 1) * 0.01, ":OTF"));
  rows.push(line(5001, " EU\\AF", 350, 351, "SUB*"));
  const steps = parseSteps(rows.join("\n"));
  expect(steps).toHaveLength(5001);
  expect(steps[5000]).toMatchObject({ a: "EU", b: "AF", c: 2, v: 13.2 });
  expect(steps[5000].xy[0]).toBe(-10);
  const lines = joinSteps(steps);
  expect(lines).toHaveLength(2);
  expect(lines[0].v).toHaveLength(5000);
  expect(lines[0].xy).toHaveLength(10002);
});

test("a straight line is thinned to its ends", () => {
  expect(
    thin(
      [
        [0, 0],
        [1, 0.01],
        [2, 0],
        [3, 0],
      ],
      0.2,
    ),
  ).toEqual([
    [0, 0],
    [3, 0],
  ]);
});

test("a coastline is packed and unpacked again", () => {
  const ring = [
    [10, 10],
    [12, 10],
    [12, 12.3],
    [10, 12],
    [10, 10],
  ];
  const [packed] = packCoast({
    features: [{ geometry: { type: "Polygon", coordinates: [ring] } }],
  });
  expect(unpackRing(packed)).toEqual(ring.flat());
});
