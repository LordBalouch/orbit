import { expect, test } from "vitest";
import { hashForTab, tabFromHash } from "../shared/card-page.ts";
import { GROUPS } from "./views.ts";

const CARDS = [
  { id: "fate", group: "universe" },
  { id: "dark-matter", group: "gravity" },
  { id: "fermi", group: "life" },
];
const LEGACY = { morkmaterie: "dark-matter" };
const from = (hash: string) => tabFromHash(hash, GROUPS, CARDS, LEGACY);

test("no address opens the first tab", () => {
  expect(from("")).toEqual({ tab: "universe" });
  expect(from("#nothing")).toEqual({ tab: "universe" });
});

test("a tab by name", () => {
  expect(from("#view=life")).toEqual({ tab: "life" });
});

test("a card opens its tab, old Norwegian names too", () => {
  expect(from("#fermi")).toEqual({ tab: "life", card: "fermi" });
  expect(from("#morkmaterie")).toEqual({ tab: "gravity", card: "dark-matter" });
});

test("the address round trips", () => {
  for (const g of GROUPS) expect(from(hashForTab(GROUPS, g.key)).tab).toBe(g.key);
  expect(hashForTab(GROUPS, "universe")).toBe("");
});
