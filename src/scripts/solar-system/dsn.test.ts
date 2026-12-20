import { readFileSync } from "node:fs";

import { PLACES, dishSize, parseNames, parseNow, rateText } from "./dsn.ts";

const NOW = readFileSync(new URL("fixtures/dsn-now.xml", import.meta.url), "utf8");

test("links are read from DSN Now", () => {
  const links = parseNow(NOW);
  const by = new Map(links.map((l) => [`${l.spacecraft} ${l.dish}`, l]));
  // Dishes that only test, or point at the network itself, are not links.
  expect(links.every((l) => l.id < 0 && l.id !== -99)).toBe(true);
  expect(links.every((l) => l.up || l.down)).toBe(true);
  expect(by.get("EURC DSS43")).toMatchObject({
    id: -159,
    siteName: "Canberra",
    size: 70,
    down: true,
    up: false,
    rate: 227300,
  });
  // One dish can carry two spacecraft at Mars at once.
  expect(by.has("MEX DSS25") && by.has("TGO DSS25")).toBe(true);
  expect(by.get("LUCY DSS26")).toMatchObject({ up: true, down: true, siteName: "Goldstone" });
});

test("names, rates and places", () => {
  const names = parseNames(
    '<spacecraftMap><spacecraft name="vgr1" friendlyName="Voyager 1"></spacecraft></spacecraftMap>',
  );
  expect(names).toEqual({ vgr1: "Voyager 1" });
  expect([
    rateText(0, true),
    rateText(160, true),
    rateText(20000, true),
    rateText(1250000, false),
  ]).toEqual(["–", "160 b/s", "20 kb/s", "1,3 Mb/s"]);
  expect([dishSize("DSS63"), dishSize("DSS25")]).toEqual([70, 34]);
  expect(PLACES["-168"]).toEqual(["mars", "Perseverance"]);
  expect(PLACES["-85"][0]).toBe("moon");
});
