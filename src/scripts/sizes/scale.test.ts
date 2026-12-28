import { scaledRows, scaledText } from "./scale.ts";
import { layOut } from "./things.ts";

const things = layOut(false);
const byKey = (key: string) => things.find((t) => t.key === key) as (typeof things)[number];
const nb = (x: string) => x.replace(/\s/g, " ");

test("with the Sun a football, the Earth is a grain of sand and Jupiter a marble", () => {
  const rows = scaledRows(things, byKey("sun"), 0.22);
  const row = (key: string) => rows.find((r) => r.thing.key === key) as (typeof rows)[number];
  expect(nb(scaledText(row("sun")))).toBe("22 cm, som en fotball");
  expect(nb(scaledText(row("earth")))).toMatch(/^2 mm, som et knappenålshode$/);
  expect(nb(scaledText(row("jupiter")))).toMatch(/^2,2 cm, som en klinkekule$/);
  expect(scaledText(row("person"))).toMatch(/for lite til å se$/);
});
