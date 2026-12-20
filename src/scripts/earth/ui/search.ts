/* Search: Ctrl-K or /. */

import { tr } from "../../shared/language.ts";
import { $, $$, closest, esc } from "../format.ts";
import { TYPE_NAMES } from "../words.ts";
import type { App } from "../app.ts";

export function createSearch(app: App) {
  const { D, n, owners } = app;
  const search = $("#search"),
    input = $("#search input") as HTMLInputElement,
    results = $("#search ul");
  const labels = Array.from({ length: n }, (_, i) =>
    `${D.name[i]} ${app.nice(i)} ${D.family[i]}`.toLowerCase(),
  );
  let hits: number[] = [],
    cursor = 0;
  function openSearch() {
    search.hidden = false;
    input.value = "";
    find("");
    input.focus();
  }
  function closeSearch() {
    search.hidden = true;
  }
  function find(q: string) {
    q = q.trim().toLowerCase();
    hits = [];
    if (q) {
      const num = /^\d+$/.test(q) ? Number(q) : null;
      for (let i = 0; i < n && hits.length < 400; i++) {
        if ((num && D.norad[i] === num) || labels[i].includes(q)) hits.push(i);
      }
      const score = (i: number) =>
        (D.norad[i] === num
          ? -2
          : app.nice(i).toLowerCase().startsWith(q) || D.name[i].toLowerCase().startsWith(q)
            ? -1
            : 0) + (D.wiki[i] >= 0 ? -0.5 : 0);
      hits.sort((a, b) => score(a) - score(b));
      hits = hits.slice(0, 10);
    } else {
      hits = ["ISS (ZARYA)", "HST", "CSS (TIANHE)", "NOAA 19"]
        .map((s) => D.name.indexOf(s))
        .filter((i) => i >= 0);
    }
    cursor = 0;
    results.innerHTML = hits.length
      ? hits
          .map(
            (i, k) =>
              `<li><button type="button" data-i="${i}" aria-selected="${k === cursor}"><span>${esc(app.nice(i))}</span><small>${esc(TYPE_NAMES[D.type[i]] || "")} · ${esc(owners[D.owner[i]] || D.owner[i])} · NORAD ${D.norad[i]}</small></button></li>`,
          )
          .join("")
      : `<li class="muted empty">${tr("Ingen treff.", "No matches.")}</li>`;
  }
  input.addEventListener("input", () => find(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(1, hits.length);
      $$("button", results).forEach((b, k) =>
        b.setAttribute("aria-selected", String(k === cursor)),
      );
    } else if (e.key === "Enter" && hits[cursor] != null) {
      goTo(hits[cursor]);
    }
  });
  results.addEventListener("click", (e) => {
    const b = closest(e, "button[data-i]");
    if (b) goTo(Number(b.dataset.i));
  });
  search.addEventListener("click", (e) => e.target === search && closeSearch());
  function goTo(i: number) {
    closeSearch();
    if (!app.filters.inMode(i)) app.setMode(D.event[i] ? "debris" : "active");
    app.select(i, true);
  }
  return { open: openSearch, close: closeSearch, goTo, isOpen: () => !search.hidden };
}
