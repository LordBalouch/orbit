/* ORBIT, level 2: the panel's sections fold. Every section starts with a .kicker heading; all
   but the first (the panel's own heading) are folded to the heading and the start of their
   first paragraph, and open when the heading is clicked, or when the section is picked in the
   row of parts. Which sections are open is kept by name, so it survives the panel being written
   again, as it is every few seconds. */

import { partName } from "../shared/parts.ts";
import { tr } from "../shared/language.ts";

const open = new Set<string>();

/** The elements of a section: the siblings after the heading, up to the next heading. */
function bodyOf(head: Element): Element[] {
  const out: Element[] = [];
  for (
    let el = head.nextElementSibling;
    el && !el.classList.contains("kicker");
    el = el.nextElementSibling
  )
    out.push(el);
  return out;
}

function paint(head: HTMLElement): void {
  const name = partName(head.textContent ?? "");
  const on = open.has(name);
  head.classList.add("fold-head");
  head.setAttribute("role", "button");
  head.tabIndex = 0;
  head.setAttribute("aria-expanded", String(on));
  head.title = on
    ? tr("Klikk for å lukke", "Click to close")
    : tr("Klikk for å åpne", "Click to open");
  let teaser = false;
  for (const el of bodyOf(head)) {
    // The first paragraph stays as a teaser, cut to two lines while folded.
    const first = !teaser && el.tagName === "P";
    if (first) teaser = true;
    el.classList.toggle("fold-teaser", first && !on);
    el.classList.toggle("fold-hidden", !first && !on);
  }
}

/** Folds the sections of `panel` (all headings but the first). */
function foldAll(panel: HTMLElement): void {
  const heads = [...panel.querySelectorAll<HTMLElement>(".kicker")];
  heads.slice(1).forEach(paint);
  heads[0]?.classList.remove("fold-head");
}

function toggle(panel: HTMLElement, head: HTMLElement, to?: boolean): void {
  const name = partName(head.textContent ?? "");
  const on = to ?? !open.has(name);
  if (on) open.add(name);
  else open.delete(name);
  foldAll(panel);
}

export function setupFolds(panel: HTMLElement): void {
  // The observer runs before the page is painted, so a rewritten panel never shows unfolded.
  new MutationObserver(() => foldAll(panel)).observe(panel, { childList: true, subtree: true });
  panel.addEventListener("click", (e) => {
    const target = e.target as Element;
    let head = target.closest<HTMLElement>(".fold-head");
    // A click on the teaser opens its section too.
    const teaser = head ? null : target.closest(".fold-teaser");
    for (let el = teaser?.previousElementSibling; el && !head; el = el.previousElementSibling)
      if (el.classList.contains("fold-head")) head = el as HTMLElement;
    if (head && panel.contains(head)) toggle(panel, head);
  });
  panel.addEventListener("keydown", (e) => {
    const head = (e.target as Element).closest<HTMLElement>(".fold-head");
    if (!head || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    toggle(panel, head);
  });
  // Picked in the row of parts: open it.
  panel.addEventListener("orbit:part", (e) => {
    const head = e.target as HTMLElement;
    if (head.classList.contains("fold-head")) toggle(panel, head, true);
  });
  foldAll(panel);
}
