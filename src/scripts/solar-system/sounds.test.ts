import { soundsHtml } from "./sounds.ts";

test("worlds with recordings get links to NASA, the rest nothing", () => {
  const mars = soundsHtml("Mars");
  expect(mars).toContain("https://science.nasa.gov/mission/mars-2020-perseverance/sounds-of-mars/");
  expect(mars).toContain('rel="noopener"');
  expect(soundsHtml("-31")).toContain("historical-sounds");
  expect(soundsHtml("Venus")).toBe("");
});
