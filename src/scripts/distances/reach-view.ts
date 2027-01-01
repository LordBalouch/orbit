/* ORBIT, theme: the distance ladder, «How far can you see?» in the tab «How far?». A button
   for each instrument, a card with what it gathers and the furthest thing it shows, and all five
   on one logarithmic bar. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { RUNG_TEXT } from "./rung-text.ts";
import { INSTRUMENTS, fainterThanEye, lightGathered } from "./reach.ts";
import { fmt, fmt0, shortLightYears } from "./format.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
/** The bars run from a million to a hundred billion light years. */
const LOW = 6;
const HIGH = 11;
const at = (ly: number) => `${(100 * (Math.log10(ly) - LOW)) / (HIGH - LOW)}%`;

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const raised = (n: number) =>
  String(n)
    .split("")
    .map((d) => SUPERSCRIPT[Number(d)])
    .join("");

/** A large count, as a power of ten once it gets long. */
function times(n: number): string {
  if (n < 1e4) return fmt0.format(n);
  const power = Math.floor(Math.log10(n));
  return `${fmt.format(n / 10 ** power)} ${tr("·", "×")} 10${raised(power)}`;
}

export function setupReach(): void {
  const choose = document.querySelector("#reach-pick");
  const card = document.querySelector("#reach-card");
  const rows = document.querySelector("#reach-rows");
  if (!choose || !card || !rows) return;

  function show(key: string): void {
    const it = INSTRUMENTS.find((i) => i.key === key) ?? INSTRUMENTS[0];
    for (const b of choose?.querySelectorAll("[data-reach]") ?? [])
      b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.reach === it.key));
    const light = lightGathered(it.mm);
    const faint = fainterThanEye(it.faintest);
    const gathers =
      it.key === "eye"
        ? tr(
            `En pupill på 7 mm når ned til størrelsesklasse ${fmt.format(it.faintest)}.`,
            `A 7 mm pupil reaches down to magnitude ${fmt.format(it.faintest)}.`,
          )
        : tr(
            `Samler ${times(light)} ganger så mye lys som øyet og når ned til størrelsesklasse ${fmt.format(it.faintest)}, ${times(faint)} ganger svakere enn øyet ser.`,
            `Gathers ${times(light)} times as much light as the eye and reaches down to magnitude ${fmt.format(it.faintest)}, ${times(faint)} times fainter than the eye sees.`,
          );
    if (card)
      card.innerHTML = `<h3>${pick(it.name)}</h3><p>${gathers}</p><p>${tr("Det fjerneste", "The furthest")}: <b>${pick(it.furthest)}</b>, <span class="mono">${shortLightYears(it.ly)}</span>. ${tr("Avstanden står på", "Its distance stands on")}: ${pick(RUNG_TEXT[it.by].name).toLowerCase()}.</p><p class="muted">${pick(it.note)}</p>`;
    for (const li of rows?.querySelectorAll("li") ?? [])
      li.classList.toggle("on", (li as HTMLElement).dataset.reach === it.key);
  }

  rows.innerHTML = INSTRUMENTS.map(
    (i) =>
      `<li data-reach="${i.key}"><span><b>${pick(i.name)}</b></span><div class="ped-track" aria-hidden="true"><i style="width:${at(i.ly)}"></i></div><em class="mono">${pick(i.furthest)}: ${shortLightYears(i.ly)}</em></li>`,
  ).join("");
  choose.innerHTML = INSTRUMENTS.map(
    (i) =>
      `<button type="button" data-reach="${i.key}" aria-pressed="false">${pick(i.name)}</button>`,
  ).join("");
  choose.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-reach]");
    if (button?.dataset.reach) show(button.dataset.reach);
  });
  show("eye");
}
