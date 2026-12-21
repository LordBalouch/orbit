import { fitRoute, pickPhotos, season } from "./mars.ts";

test("the season on each half of Mars", () => {
  expect(season(341)).toBe("vinter i nord, sommer i sør");
  expect(season(10)).toBe("vår i nord, høst i sør");
  expect(season(-10)).toBe("vinter i nord, sommer i sør");
});

test("a route fits its box, north up, with one scale both ways", () => {
  // 0.1° east and 0.05° north of the start, at the equator.
  const { xy, perKm } = fitRoute(
    [
      [137, 0],
      [137.1, 0],
      [137.1, 0.05],
    ],
    300,
    190,
  );
  const [a, b, c] = xy;
  expect(a[1]).toBeCloseTo(b[1], 6);
  expect(c[1]).toBeLessThan(b[1]); // north is up
  expect(b[0] - a[0]).toBeCloseTo(2 * (b[1] - c[1]), 3);
  expect(b[0] - a[0]).toBeCloseTo(0.1 * 59.157 * perKm, 2);
});

test("the pictures: landscape cameras first, one of each before repeats", () => {
  const got = pickPhotos(
    ["WATSON", "WATSON", "Navcam", "Navcam", "ChemCam"].map((camera, k) => ({ camera, k })),
    4,
  );
  expect(got.map((p) => p.camera)).toEqual(["Navcam", "WATSON", "ChemCam", "Navcam"]);
});
