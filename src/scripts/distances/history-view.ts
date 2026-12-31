/* ORBIT, theme: the distance ladder, the tab «History»: how far off each measurement was, as a
   bar out from «right» on a logarithmic scale, and the Great Debate, where you pick a side. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { DEBATE, HISTORY, V1_PICTURE, wrongBy } from "./history.ts";
import type { RungPicture } from "./pictures.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const two = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumSignificantDigits: 2 });
const three = new Intl.NumberFormat(EN ? "en-GB" : "nb-NO", { maximumSignificantDigits: 3 });
/** The bars run from 30 times too small to 30 times too large. */
const REACH = Math.log10(30);

function amount(n: number): string {
  if (n >= 1e9) return `${three.format(n / 1e9)} ${tr("mrd.", "billion")}`;
  if (n >= 1e6) return `${three.format(n / 1e6)} ${tr("mill.", "million")}`;
  return three.format(n);
}

function howWrong(ratio: number): string {
  const percent = (ratio - 1) * 100;
  if (Math.abs(percent) < 10) return `${percent < 0 ? "−" : "+"}${two.format(Math.abs(percent))} %`;
  return ratio < 1
    ? tr(`${two.format(1 / ratio)} ganger for lite`, `${two.format(1 / ratio)} times too small`)
    : tr(`${two.format(ratio)} ganger for stort`, `${two.format(ratio)} times too large`);
}

function bar(ratio: number): string {
  const x = Math.max(-1, Math.min(1, Math.log10(ratio) / REACH)) * 50;
  const left = x < 0 ? 50 + x : 50;
  return `<div class="hist-track" aria-hidden="true"><i class="${ratio < 1 ? "small" : "large"}" style="left:${left}%;width:${Math.max(0.6, Math.abs(x))}%"></i></div>`;
}

const year = (y: number) => (y < 0 ? tr(`${-y} f.Kr.`, `${-y} BC`) : String(y));

export function setupHistory(openPicture: (p: RungPicture) => void): void {
  const groups = document.querySelector("#history-groups");
  const debate = document.querySelector("#debate");
  const end = document.querySelector<HTMLElement>("#debate-end");
  if (!groups || !debate || !end) return;
  const scale = `<div class="hist-scale" aria-hidden="true"><span></span><span></span><span class="hist-ends"><span>${tr("30 ganger for lite", "30 times too small")}</span><span>${tr("riktig", "right")}</span><span>${tr("30 ganger for stort", "30 times too large")}</span></span><span></span></div>`;
  groups.innerHTML = HISTORY.map(
    (g) =>
      `<section class="hist-group"><h3>${pick(g.name)}</h3>${scale}<ul class="hist-rows">${g.estimates
        .map((e) => {
          const ratio = wrongBy(e);
          return `<li><span class="hist-year mono">${year(e.year)}</span><span class="hist-who"><b>${pick(e.who)}</b> <span class="mono">${amount(e.value)} ${pick(g.unit)}</span><small>${pick(e.note)}</small></span>${bar(ratio)}<em class="mono">${howWrong(ratio)}</em></li>`;
        })
        .join("")}</ul></section>`,
  ).join("");

  debate.innerHTML = DEBATE.map(
    (q, k) => `<div class="debate-q" role="group" aria-labelledby="debate-ask-${k}">
      <p class="debate-ask" id="debate-ask-${k}">${k + 1}. ${pick(q.ask)}</p>
      <div class="debate-sides">
        <button type="button" class="btn" data-q="${k}" data-side="shapley" aria-pressed="false"><b>Shapley:</b> ${pick(q.shapley)}</button>
        <button type="button" class="btn" data-q="${k}" data-side="curtis" aria-pressed="false"><b>Curtis:</b> ${pick(q.curtis)}</button>
      </div>
      <p class="debate-answer" id="debate-answer-${k}" aria-live="polite"></p>
    </div>`,
  ).join("");
  const answered = new Set<number>();
  debate.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-side]");
    if (!button) return;
    const k = Number(button.dataset.q);
    const q = DEBATE[k];
    for (const b of debate.querySelectorAll<HTMLElement>(`[data-q="${k}"]`))
      b.setAttribute("aria-pressed", String(b === button));
    const verdict =
      q.right === "neither"
        ? tr("Ingen av dem.", "Neither.")
        : q.right === button.dataset.side
          ? tr("Riktig valgt.", "Right choice.")
          : tr("Feil side.", "Wrong side.");
    const out = debate.querySelector(`#debate-answer-${k}`);
    if (out) out.innerHTML = `<b>${verdict}</b> ${pick(q.answer)}`;
    answered.add(k);
    if (answered.size === DEBATE.length) end.hidden = false;
  });
  const picture = end.querySelector<HTMLImageElement>("img");
  if (picture) picture.src = new URL(`img/${V1_PICTURE.file}`, document.baseURI).href;
  end.querySelector("button")?.addEventListener("click", () => openPicture(V1_PICTURE));
}
