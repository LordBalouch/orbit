/* ORBIT, level 1: small helpers for the page: elements, numbers, dates and times. */

import { LOCALE, tr } from "../shared/language.ts";

export { PREFERS_STILL as STILL } from "../shared/environment.ts";
export { escapeHtml as esc } from "../shared/explorer.ts";

/** The first element that matches, or throws: the page has them all. */
export function $<T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
/** The first element that matches, or null: for parts of the panel that come and go. */
export const find = <T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
) => root.querySelector<T>(selector);
export const $$ = <T extends HTMLElement = HTMLElement>(
  selector: string,
  root: ParentNode = document,
) => [...root.querySelectorAll<T>(selector)];
export const nf = new Intl.NumberFormat(LOCALE);
export const nf1 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// Colours for the point shader, as linear values (the last pass turns them back into display colours).
export const hex = (h: string) =>
  [1, 3, 5].map((k) => Math.pow(parseInt(h.slice(k, k + 2), 16) / 255, 2.2));
export const longDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso + (iso.length === 10 ? "T00:00:00Z" : "")).toLocaleDateString(LOCALE, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      })
    : "–";
export const clockTime = (ms: number) =>
  new Date(ms).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
export const dayTime = (ms: number) =>
  new Date(ms).toLocaleString(LOCALE, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export const period = (min: number) =>
  min >= 90
    ? `${Math.floor(min / 60)} ${tr("t", "h")} ${Math.round(min % 60)} min`
    : `${nf1.format(min)} min`;

/** The element round the event's target that matches, or null. */
export const closest = <T extends HTMLElement = HTMLElement>(e: Event, selector: string) =>
  (e.target as Element | null)?.closest<T>(selector) ?? null;
