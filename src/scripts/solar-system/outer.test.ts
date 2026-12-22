import { EDGES, lightTime, outerHtml, ring } from "./outer.ts";

test("the edges grow outwards", () => {
  for (let i = 1; i < EDGES.length; i++) expect(EDGES[i].r).toBeGreaterThan(EDGES[i - 1].r);
});

test("a ring closes on itself at its radius", () => {
  const pts = ring(120, 64);
  expect(pts.length).toBe(65 * 3);
  expect(pts[0]).toBeCloseTo(120, 6);
  expect(pts[64 * 3]).toBeCloseTo(120, 6);
  expect(Math.hypot(pts[30], pts[31])).toBeCloseTo(120, 4);
});

test("light time", () => {
  expect(lightTime(120)).toBe("16,6 lystimer");
  expect(lightTime(500)).toBe("3 lysdøgn");
  const html = outerHtml(false, 172.4, 143.9);
  expect(html).toContain("Voyager 1");
  expect(html).toContain('data-act="outer"');
});
