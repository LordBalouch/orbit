/* ORBIT, theme: the distance ladder, the exercise «Build the ladder». The six rungs in a list
   with the top of the ladder at the top, buttons to move each up or down, and a check that tells
   what each wrong one needs. */

import { EN, tr } from "../shared/language.ts";
import type { Bilingual } from "../shared/pages.ts";
import { RUNGS } from "./ladder.ts";
import { RUNG_TEXT } from "./rung-text.ts";
import { PIECES, moved, rightPlaces, shuffled } from "./puzzle.ts";

const pick = (words: Bilingual) => words[EN ? 1 : 0];

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export function setupPuzzle(): { show: () => void; hide: () => void } {
  const list = element("#puzzle-list");
  const check = element<HTMLButtonElement>("#puzzle-check");
  const again = element<HTMLButtonElement>("#puzzle-again");
  const out = element("#puzzle-out");
  let order = shuffled();
  let moves = 0;
  let checked = false;

  function draw(focus?: { piece: number; dir: string }): void {
    const right = rightPlaces(order);
    const places = order.map((piece, place) => ({ piece, place })).reverse();
    list.innerHTML = places
      .map(({ piece, place }) => {
        const p = PIECES[piece];
        const name = pick(RUNG_TEXT[p.key].name);
        const color = RUNGS.find((r) => r.key === p.key)?.color ?? "#fff";
        const state = checked ? (right[place] ? " right" : " wrong") : "";
        const mark = checked ? (right[place] ? "✓" : "✗") : "";
        const needs =
          checked && !right[place] ? `<p>${tr("Står på", "Stands on")}: ${pick(p.needs)}</p>` : "";
        return `<li class="puzzle-piece${state}" style="--c:${color}"><span class="puzzle-place mono">${place + 1}</span><b>${name}</b><span class="puzzle-mark" aria-hidden="true">${mark}</span><span class="puzzle-moves"><button type="button" class="btn" data-piece="${piece}" data-dir="up" aria-label="${tr(`Flytt ${name} opp`, `Move ${name} up`)}"${place === order.length - 1 ? " disabled" : ""}>▲</button><button type="button" class="btn" data-piece="${piece}" data-dir="down" aria-label="${tr(`Flytt ${name} ned`, `Move ${name} down`)}"${place === 0 ? " disabled" : ""}>▼</button></span>${needs}</li>`;
      })
      .join("");
    if (focus) {
      const button =
        list.querySelector<HTMLButtonElement>(
          `[data-piece="${focus.piece}"][data-dir="${focus.dir}"]:not([disabled])`,
        ) ?? list.querySelector<HTMLButtonElement>(`[data-piece="${focus.piece}"]:not([disabled])`);
      button?.focus();
    }
  }

  list.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-piece]");
    if (!button) return;
    const piece = Number(button.dataset.piece);
    const dir = button.dataset.dir ?? "up";
    order = moved(order, order.indexOf(piece), dir === "up" ? 1 : -1);
    moves++;
    checked = false;
    out.textContent = "";
    draw({ piece, dir });
  });
  check.addEventListener("click", () => {
    checked = true;
    const right = rightPlaces(order).filter(Boolean).length;
    out.textContent =
      right === PIECES.length
        ? tr(
            `Stigen står! ${moves} flytt. Hvert trinn står på det under, og en feil nederst følger med helt til toppen.`,
            `The ladder stands! ${moves} moves. Each rung stands on the one below, and an error at the bottom is carried all the way up.`,
          )
        : tr(
            `${right} av ${PIECES.length} på rett plass. Les hva de andre står på.`,
            `${right} of ${PIECES.length} in the right place. Read what the others stand on.`,
          );
    draw();
  });
  again.addEventListener("click", () => {
    order = shuffled();
    moves = 0;
    checked = false;
    out.textContent = "";
    draw();
  });
  draw();
  return { show: () => undefined, hide: () => undefined };
}
