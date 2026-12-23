import { expect, test } from "vitest";
import { forkHtml } from "./tuning-fork.ts";

test("each part is a button for its type, and the chosen one is lit", () => {
  const html = forkHtml(1, [10, 20, 30, 40, 50]);
  for (const t of [0, 1, 2, 3]) expect(html).toContain(`data-type="${t}"`);
  expect(html.match(/tf-part on/g)?.length).toBe(1);
  expect(html).toMatch(/tf-part on" data-act="fork" data-type="1"/);
  expect(html).toContain(">20<");
});

test("nothing lit when no type is chosen", () => {
  expect(forkHtml(null, [0, 0, 0, 0, 0])).not.toContain("tf-part on");
});
