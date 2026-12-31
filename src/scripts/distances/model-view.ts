/* ORBIT, theme: the distance ladder, the tab «How far?»: the ladder as a model where you live.
   Pick how big the Sun is, and read how far away everything else would be, next to a distance
   you know. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { LANDMARKS, LIGHT_YEAR_KM } from "./ladder.ts";
import { shortLightYears } from "./format.ts";
import { EARTH_DIAMETER_KM, SUN_SIZES, modelMetres, nearest } from "./model.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const three = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumSignificantDigits: 3 });
const two = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumSignificantDigits: 2 });

function length(m: number): string {
  if (m < 1e-12) return `${three.format(m * 1e15)} fm`;
  if (m < 1e-9) return `${three.format(m * 1e12)} pm`;
  if (m < 1e-6) return `${three.format(m * 1e9)} nm`;
  if (m < 1e-3) return `${three.format(m * 1e6)} µm`;
  if (m < 0.01) return `${three.format(m * 1000)} mm`;
  if (m < 1) return `${three.format(m * 100)} cm`;
  if (m < 1000) return `${three.format(m)} m`;
  if (m < 1e9) return `${three.format(m / 1000)} km`;
  if (m < 1e12)
    return tr(`${three.format(m / 1e9)} mill. km`, `${three.format(m / 1e9)} million km`);
  if (m < 1e15)
    return tr(`${three.format(m / 1e12)} mrd. km`, `${three.format(m / 1e12)} billion km`);
  return shortLightYears(m / 1000 / LIGHT_YEAR_KM);
}

function like(m: number): string {
  const { times, name } = nearest(m);
  if (times > 0.75 && times < 1.35) return tr(`omtrent ${pick(name)}`, `about ${pick(name)}`);
  return `${two.format(times)} × ${pick(name)}`;
}

export function setupModel(): void {
  const choose = document.querySelector("#model-sun");
  const rows = document.querySelector("#model-rows");
  if (!choose || !rows) return;

  function show(key: string): void {
    const size = SUN_SIZES.find((s) => s.key === key) ?? SUN_SIZES[0];
    for (const b of choose?.querySelectorAll("[data-sun]") ?? [])
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.sun === size.key));
    const earth = modelMetres(EARTH_DIAMETER_KM, size.sunM);
    const first = `<li><span><b>${tr("Jorda selv", "The Earth itself")}</b></span><em class="mono">${length(earth)}</em><span class="muted">${tr("bred", "across")}, ${like(earth)}</span></li>`;
    if (!rows) return;
    rows.innerHTML =
      first +
      LANDMARKS.slice(1)
        .map(([ly, name]) => {
          const m = modelMetres(ly * LIGHT_YEAR_KM, size.sunM);
          return `<li><span><b>${pick(name)}</b></span><em class="mono">${length(m)}</em><span class="muted">${tr("unna", "away")}, ${like(m)}</span></li>`;
        })
        .join("");
  }

  choose.innerHTML = SUN_SIZES.map(
    (s) =>
      `<button type="button" data-sun="${s.key}" aria-pressed="false">${pick(s.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-sun]");
    if (button?.dataset.sun) show(button.dataset.sun);
  });
  show("football");
}
