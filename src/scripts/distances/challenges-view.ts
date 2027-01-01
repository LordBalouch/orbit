/* ORBIT, theme: the distance ladder, «The challenge on each tab». Each [data-challenge] box gets
   its question and three answers; a right answer is kept in the browser, and every box shows how
   many of the five are done. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { CHALLENGES, solvedFrom, withSolved } from "./challenges.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];
const KEY = "orbit-distance-challenges";

function load(): string[] {
  try {
    return solvedFrom(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}
function save(list: readonly string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // a private window may refuse; the count then lasts for this visit
  }
}

export function setupChallenges(): void {
  let solved = load();
  const boxes = [...document.querySelectorAll<HTMLElement>("[data-challenge]")];

  function progress(): string {
    const n = solved.length;
    const all = CHALLENGES.length;
    return n === all
      ? tr(
          `★ Alle ${all} utfordringene klart. Du kan stigen!`,
          `★ All ${all} challenges done. You know the ladder!`,
        )
      : tr(`${n} av ${all} utfordringer klart.`, `${n} of ${all} challenges done.`);
  }

  for (const box of boxes) {
    const c = CHALLENGES.find((x) => x.key === box.dataset.challenge);
    if (!c) continue;
    const id = `challenge-${c.key}`;
    box.innerHTML = `<h3 id="${id}">${tr("Utfordringen", "The challenge")}: ${pick(c.question)}</h3><div class="row" role="group" aria-labelledby="${id}">${c.options
      .map(
        (o, k) =>
          `<button type="button" class="btn" data-answer="${k}" aria-pressed="false">${pick(o)}</button>`,
      )
      .join(
        "",
      )}</div><p class="challenge-out" aria-live="polite"></p><p class="challenge-count note">${progress()}</p>`;
    box.addEventListener("click", (e) => {
      const button = (e.target as Element).closest<HTMLElement>("[data-answer]");
      if (!button) return;
      const k = Number(button.dataset.answer);
      for (const b of box.querySelectorAll("[data-answer]"))
        b.setAttribute("aria-pressed", String(b === button));
      const right = k === c.right;
      if (right && !solved.includes(c.key)) {
        solved = withSolved(solved, c.key);
        save(solved);
        for (const count of document.querySelectorAll(".challenge-count"))
          count.textContent = progress();
      }
      const out = box.querySelector(".challenge-out");
      if (out)
        out.innerHTML = `<b>${right ? tr("Riktig!", "Right!") : tr("Ikke helt.", "Not quite.")}</b> ${right ? pick(c.why) : tr("Se på fanen en gang til og prøv igjen.", "Look at the tab once more and try again.")}`;
    });
  }
}
