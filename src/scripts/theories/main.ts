/* ORBIT, theme: theories. The page: one card per idea in five tabs (shared/card-page.ts), each
   with how solid the idea is, and what could settle it. */

import { mountCards } from "../shared/card-page.ts";
import { addLanguageButton, tr } from "../shared/language.ts";
import { CARDS, LEGACY_CARD_IDS, SUPPORT_LABELS } from "./cards.ts";
import { DECIDERS } from "./deciders.ts";
import { seeAlso } from "./links.ts";
import { GROUPS } from "./views.ts";

/** How solid the idea is, as a label over the title. */
function support(id: string): string {
  const level = CARDS.find((c) => c.id === id)?.support;
  return level ? `<span class="th-level ${level}">${SUPPORT_LABELS[level]}</span>` : "";
}

/** What could settle the idea, in a box of its own, and the links on. */
function more(id: string): string {
  const text = DECIDERS[id];
  const decider = text
    ? `<p class="th-decider"><b>${tr("Hva kan avgjøre det?", "What could settle it?")}</b> ${text}</p>`
    : "";
  return decider + seeAlso(id);
}

addLanguageButton();
const box = document.querySelector<HTMLElement>("#cards");
if (box) mountCards(box, GROUPS, CARDS, { head: support, more, aliases: LEGACY_CARD_IDS });
