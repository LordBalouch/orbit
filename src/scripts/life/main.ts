/* ORBIT, theme: life in space. Where life could be, how we would know it, and who could see us. */

import { mountCards, type Tab } from "../shared/card-page.ts";
import { addLanguageButton, tr } from "../shared/language.ts";
import { FAR_CARDS } from "./far-cards.ts";
import { lifeLinks } from "./links.ts";
import { NEAR_CARDS } from "./near-cards.ts";

const TABS: readonly Tab[] = [
  { key: "near", label: tr("I solsystemet", "In the solar system") },
  { key: "far", label: tr("Langt unna", "Far away") },
];

addLanguageButton();
const box = document.querySelector<HTMLElement>("#cards");
if (box) mountCards(box, TABS, [...NEAR_CARDS, ...FAR_CARDS], { more: lifeLinks });
