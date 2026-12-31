/* ORBIT, theme: the distance ladder, the tab «How far?»: how long the trip to each landmark
   takes with the vehicle you pick, on a logarithmic bar with a day, a lifetime and the age of
   the universe marked. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { LANDMARKS, LIGHT_YEAR_KM } from "./ladder.ts";
import { shortLightYears } from "./format.ts";
import { UNIVERSE_YEARS, VEHICLES, YEAR_S, travelSeconds } from "./travel.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const three = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumSignificantDigits: 3 });
/** The bars run from one second to 10²⁵ seconds (300 million billion years). */
const TOP = 25;
const at = (seconds: number) => `${(Math.max(0, Math.log10(seconds)) / TOP) * 100}%`;

function duration(s: number): string {
  const f = three.format.bind(three);
  if (s < 60) return tr(`${f(s)} sekunder`, `${f(s)} seconds`);
  if (s < 3600) return tr(`${f(s / 60)} minutter`, `${f(s / 60)} minutes`);
  if (s < 2 * 86_400) return tr(`${f(s / 3600)} timer`, `${f(s / 3600)} hours`);
  const years = s / YEAR_S;
  if (years < 1) return tr(`${f(s / 86_400)} døgn`, `${f(s / 86_400)} days`);
  if (years < 1000) return tr(`${f(years)} år`, `${f(years)} years`);
  if (years < 1e6) return tr(`${f(years / 1000)} tusen år`, `${f(years / 1000)} thousand years`);
  if (years < 1e9) return tr(`${f(years / 1e6)} mill. år`, `${f(years / 1e6)} million years`);
  return tr(`${f(years / 1e9)} mrd. år`, `${f(years / 1e9)} billion years`);
}

export function setupTravel(): void {
  const choose = document.querySelector("#travel-by");
  const rows = document.querySelector("#travel-rows");
  const note = document.querySelector("#travel-note");
  if (!choose || !rows || !note) return;
  const marks: [number, string][] = [
    [86_400, tr("et døgn", "a day")],
    [80 * YEAR_S, tr("et liv", "a lifetime")],
    [UNIVERSE_YEARS * YEAR_S, tr("universets alder", "the age of the universe")],
  ];
  const ticks = marks.map(([s]) => `<b style="left:${at(s)}"></b>`).join("");
  const scale = `<li class="travel-scale" aria-hidden="true"><span></span><div class="travel-track">${marks
    .map(([s, name]) => `<em style="left:${at(s)}">${name}</em>`)
    .join("")}</div><span></span></li>`;
  const targets = LANDMARKS.slice(1, -1);

  function show(key: string): void {
    const vehicle = VEHICLES.find((v) => v.key === key) ?? VEHICLES[1];
    for (const b of choose?.querySelectorAll("[data-by]") ?? [])
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.by === vehicle.key));
    if (note) note.textContent = pick(vehicle.note);
    if (!rows) return;
    rows.innerHTML =
      scale +
      targets
        .map(([ly, name]) => {
          const s = travelSeconds(ly * LIGHT_YEAR_KM, vehicle.kms);
          const older = s > UNIVERSE_YEARS * YEAR_S;
          return `<li${older ? ' class="older"' : ""}><span><b>${pick(name)}</b> <span class="mono">${shortLightYears(ly)}</span></span><div class="travel-track" aria-hidden="true">${ticks}<i style="width:${at(s)}"></i></div><em class="mono">${duration(s)}${older ? tr(" – eldre enn universet", " – older than the universe") : ""}</em></li>`;
        })
        .join("");
  }

  choose.innerHTML = VEHICLES.map(
    (v) => `<button type="button" data-by="${v.key}" aria-pressed="false">${pick(v.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-by]");
    if (button?.dataset.by) show(button.dataset.by);
  });
  show("car");
}
