import { parseComets } from "./comets.ts";

test("JPL's rows become comets; those without brightness are left out", () => {
  const fields = ["full_name", "pdes", "q", "e", "i", "om", "w", "tp", "M1", "K1"];
  const out = parseComets({
    fields,
    data: [
      [
        "  24P/Schaumasse",
        "24P",
        "1.18",
        "0.708",
        "11.5",
        "78.3",
        "58.5",
        "2461049.05",
        "14.6",
        "8",
      ],
      ["  C/2026 Z9 (Nobody)", "C/2026 Z9", "2.0", "1.0", "40", "10", "20", "2461500", null, null],
    ],
  });
  expect(out).toEqual([
    {
      name: "24P/Schaumasse",
      pdes: "24P",
      q: 1.18,
      e: 0.708,
      i: 11.5,
      node: 78.3,
      peri: 58.5,
      tp: 2461049.05,
      M1: 14.6,
      K1: 8,
    },
  ]);
});
