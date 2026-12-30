/* ORBIT, theme: the cosmic calendar. All the events as one table, to read through, to search, and
   for screen readers: what happened and what is to come, each with its date in the calendar and
   how long ago it was. A name goes to the event. */

import { tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";
import type { EventKind } from "./timeline.ts";
import { KINDS, shortAgo, whenText } from "./words.ts";
import { iconSvg } from "./icons.ts";

interface ListEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
  text: string;
}

const searchable = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Fill the dialog in an overlay with the table; go is called with the event chosen. */
export function setupList(
  overlay: HTMLElement,
  events: readonly ListEvent[],
  go: (index: number) => void,
): { open: () => void } {
  const row = (i: number) => {
    const e = events[i];
    return `<tr data-row="${i}">
      <td><button type="button" class="cal-list-name" data-ev="${i}" style="--kind:${KINDS[e.kind].color}">${iconSvg(e.key)}${escapeHtml(e.name)}</button><small>${escapeHtml(e.text)}</small></td>
      <td class="mono">${escapeHtml(whenText(e.age))}</td>
      <td class="mono">${escapeHtml(shortAgo(e.age))}</td>
      <td>${escapeHtml(KINDS[e.kind].label)}</td>
    </tr>`;
  };
  const past = events.flatMap((e, i) => (e.age >= 0 ? [i] : []));
  const future = events.flatMap((e, i) => (e.age < 0 ? [i] : []));
  const group = (title: string, list: number[]) =>
    `<tbody><tr class="cal-list-group"><th colspan="4" scope="colgroup">${title}</th></tr>${list.map(row).join("")}</tbody>`;
  const dialog = overlay.querySelector<HTMLElement>("[role=dialog]");
  if (!dialog) return { open: () => undefined };
  dialog.insertAdjacentHTML(
    "beforeend",
    `<label class="cal-search"><span>${tr("Søk", "Search")}</span><input type="search" autocomplete="off" /></label>
    <p class="note cal-list-count" aria-live="polite"></p>
    <div class="cal-list-wrap">
      <table>
        <thead><tr><th scope="col">${tr("Hendelse", "Event")}</th><th scope="col">${tr("I kalenderen", "In the calendar")}</th><th scope="col">${tr("Hvor lenge siden", "How long ago")}</th><th scope="col">${tr("Slag", "Kind")}</th></tr></thead>
        ${group(tr("Det som har skjedd", "What has happened"), past)}
        ${group(tr("Det som kommer, neste år", "What is to come, next year"), future)}
      </table>
    </div>`,
  );
  const input = dialog.querySelector("input") as HTMLInputElement;
  const count = dialog.querySelector(".cal-list-count") as HTMLElement;
  const rows = [...dialog.querySelectorAll<HTMLElement>("[data-row]")];
  const words = events.map((e) => searchable(`${e.name} ${e.text}`));

  function filter(): void {
    const wanted = searchable(input.value.trim());
    let shown = 0;
    for (const r of rows) {
      const hit = !wanted || words[Number(r.dataset.row)].includes(wanted);
      r.hidden = !hit;
      if (hit) shown++;
    }
    count.textContent = tr(
      `${shown} av ${events.length} hendelser`,
      `${shown} of ${events.length} events`,
    );
  }
  input.addEventListener("input", filter);
  dialog.addEventListener("click", (e) => {
    const button = (e.target as Element).closest<HTMLElement>("[data-ev]");
    if (!button) return;
    overlay.hidden = true;
    go(Number(button.dataset.ev));
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || (e.target as Element).closest("[data-close]"))
      overlay.hidden = true;
  });
  filter();
  return {
    open() {
      overlay.hidden = false;
      input.focus();
    },
  };
}
