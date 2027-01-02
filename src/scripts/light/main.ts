/* ORBIT, theme: light. Everything we know about the sky came as light: the page shows the kinds
   of light, what colour says about heat, the bar codes of the atoms and the Doppler wobble. */

import { mountCards, type Tab } from "../shared/card-page.ts";
import { addLanguageButton, tr } from "../shared/language.ts";
import { LINE_CARDS } from "./lines-cards.ts";
import { lightLinks } from "./links.ts";
import { SPECTRUM_CARDS } from "./spectrum-cards.ts";

const TABS: readonly Tab[] = [
  { key: "spectrum", label: tr("Spekteret", "The spectrum") },
  { key: "lines", label: tr("Strekkodene", "The bar codes") },
];

addLanguageButton();
const box = document.querySelector<HTMLElement>("#cards");
if (box) mountCards(box, TABS, [...SPECTRUM_CARDS, ...LINE_CARDS], { more: lightLinks });
