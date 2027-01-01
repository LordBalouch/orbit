/* ORBIT, theme: theories. The cards are split into five tabs, and the address says which one
   is open: #view=gravity, or the name of a card (#hubble, or an old one like #morkmaterie). */

import { tr } from "../shared/language.ts";

export type Group = "universe" | "gravity" | "meaning" | "life" | "overview";

export const GROUPS: readonly { key: Group; label: string }[] = [
  { key: "universe", label: tr("Universet", "The universe") },
  { key: "gravity", label: tr("Tyngde og materie", "Gravity and matter") },
  { key: "meaning", label: tr("Tolkninger", "Interpretations") },
  { key: "life", label: tr("Liv", "Life") },
  { key: "overview", label: tr("Oversikt", "Overview") },
];

/** The tab to open, and the card to scroll to, from the part of the address after #. */
export function fromHash(
  hash: string,
  cards: readonly { id: string; group: Group }[],
  legacy: Readonly<Record<string, string>>,
): { group: Group; card?: string } {
  const text = decodeURIComponent(hash.replace(/^#/, ""));
  const view = new URLSearchParams(text).get("view");
  const group = GROUPS.find((g) => g.key === view);
  if (group) return { group: group.key };
  const id = legacy[text] ?? text;
  const card = cards.find((c) => c.id === id);
  if (card) return { group: card.group, card: card.id };
  return { group: GROUPS[0].key };
}

/** The address for a tab: the first tab needs none. */
export function hashFor(group: Group): string {
  return group === GROUPS[0].key ? "" : `#view=${group}`;
}
