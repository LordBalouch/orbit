import { expect, test } from "vitest";
import { shortcutOut } from "./shortcut.ts";

test("Proxima by light takes four years, by the fastest probe thousands", () => {
  const out = shortcutOut(0);
  expect(out).toContain("4,2 år");
  expect(out).toMatch(/6\s620 år/);
  expect(out).toContain("negativ energi");
});

test("Andromeda by light takes millions of years", () => {
  expect(shortcutOut(3)).toContain("2,5 millioner år");
});
