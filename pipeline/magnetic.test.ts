import { parse } from "./magnetic.ts";

const file = `# IGRF test
c/s deg ord IGRF IGRF SV
g/h n m 1900.0 1905.0 2025-30
g  1  0 -31543 -31464 12.6
g  1  1  -2298  -2298 10.0
h  1  1   5922   5909 -21.5
`;

test("the coefficients are read in the page's order", () => {
  expect(parse(file)).toEqual({
    epochs: [1900, 1905],
    n: 1,
    g: [
      [-31543, -2298, 5922],
      [-31464, -2298, 5909],
    ],
    sv: [12.6, 10, -21.5],
  });
});

test("a missing coefficient stops it", () => {
  expect(() => parse(file.replace(/^h.*$/m, ""))).toThrow(/mangler h 1 1/);
});
