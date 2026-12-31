import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { ROUTES } from "./routes.ts";

const ROOT = new URL("../../../public/img/", import.meta.url);

test("each other route has a reach, an expansion rate and a credited picture", () => {
  for (const r of ROUTES) {
    expect(r.near).toBeLessThan(r.far);
    expect(r.h0[0]).toBeGreaterThan(60);
    expect(r.h0[0]).toBeLessThan(80);
    expect(r.h0[1]).toBeGreaterThan(0);
    expect(r.h0[2]).toBeGreaterThan(0);
    expect(existsSync(new URL(r.picture.file, ROOT))).toBe(true);
    expect(r.picture.license).toMatch(/^(PD|CC BY(-SA)? \d\.\d)$/);
    expect(r.picture.source).toMatch(/^https:\/\//);
  }
  expect(new Set(ROUTES.map((r) => r.key)).size).toBe(ROUTES.length);
});
