import { expect, test } from "vitest";
import { DECIDERS } from "./deciders.ts";

test("every card says what could settle it", () => {
  const ids = [
    "fate",
    "hubble",
    "inflation",
    "first-elements",
    "einstein",
    "dark-matter",
    "fine-tuning",
    "multiverse",
    "double-slit",
    "many-worlds",
    "fermi",
    "hawking",
    "wormholes",
    "dimensions",
  ];
  for (const id of ids) expect(DECIDERS[id]?.length).toBeGreaterThan(80);
});
