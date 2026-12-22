/* Light times. */

import { AU_LIGHT_S, lightHtml, lightWords } from "./light.ts";

test("light reaches the Earth in 8 minutes 19 seconds, Neptune in over four hours", () => {
  expect(lightWords(AU_LIGHT_S)).toBe("8 min 19 s");
  expect(lightWords(30.07 * AU_LIGHT_S)).toMatch(/^4 [th] 10 min$/);
  expect(lightWords(42)).toBe("42 s");
});

test("the planets the beam has passed are ticked off", () => {
  const rows = [
    { name: "Merkur", r: 0.39 },
    { name: "Jorda", r: 1 },
  ];
  const html = lightHtml(rows, { t: 300, speed: 1 });
  expect(html.match(/class="lit"/g)?.length).toBe(1);
  expect(lightHtml(rows, null)).not.toContain("lit");
});
