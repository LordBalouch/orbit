import { expect, test } from "vitest";
import { LINKS, seeAlso } from "./links.ts";

test("two links are joined with «og»", () => {
  const line = seeAlso("hubble");
  expect(line).toContain('href="distances.html"');
  expect(line).toContain('href="distances.html#view=pedigree"');
  expect(line).toMatch(/<\/a> og <a/);
});

test("a card without links gets nothing", () => {
  expect(seeAlso("nowhere")).toBe("");
});

test("every link goes to a page in ORBIT", () => {
  for (const links of Object.values(LINKS))
    for (const [href] of links) expect(href).toMatch(/^[a-z-]+\.html(#.+)?$/);
});
