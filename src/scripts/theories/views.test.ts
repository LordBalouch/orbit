import { expect, test } from "vitest";
import { fromHash, GROUPS, hashFor } from "./views.ts";

const CARDS = [
  { id: "fate", group: "universe" as const },
  { id: "dark-matter", group: "gravity" as const },
  { id: "fermi", group: "life" as const },
];
const LEGACY = { morkmaterie: "dark-matter" };

test("no address opens the first tab", () => {
  expect(fromHash("", CARDS, LEGACY)).toEqual({ group: "universe" });
  expect(fromHash("#nothing", CARDS, LEGACY)).toEqual({ group: "universe" });
});

test("a tab by name", () => {
  expect(fromHash("#view=life", CARDS, LEGACY)).toEqual({ group: "life" });
});

test("a card opens its tab, old Norwegian names too", () => {
  expect(fromHash("#fermi", CARDS, LEGACY)).toEqual({ group: "life", card: "fermi" });
  expect(fromHash("#morkmaterie", CARDS, LEGACY)).toEqual({
    group: "gravity",
    card: "dark-matter",
  });
});

test("the address round trips", () => {
  for (const g of GROUPS) expect(fromHash(hashFor(g.key), CARDS, LEGACY).group).toBe(g.key);
  expect(hashFor("universe")).toBe("");
});
