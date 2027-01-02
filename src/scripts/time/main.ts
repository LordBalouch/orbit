/* ORBIT, theme: time. The sky was the first clock: the page shows midday by the Sun, the star
   day, the pole star that changes, the calendar that drifted, the day getting longer, the leap
   seconds and clocks so good they feel height. */

import { mountCards, type Tab } from "../shared/card-page.ts";
import { addLanguageButton, tr } from "../shared/language.ts";
import { CALENDAR_CARDS, CLOCK_CARDS } from "./calendar-cards.ts";
import { timeLinks } from "./links.ts";
import { SKY_CARDS } from "./sky-cards.ts";

const TABS: readonly Tab[] = [
  { key: "sky", label: tr("Himmelen", "The sky") },
  { key: "calendar", label: tr("Kalenderen", "The calendar") },
  { key: "clocks", label: tr("Klokkene", "The clocks") },
];

addLanguageButton();
const box = document.querySelector<HTMLElement>("#cards");
if (box)
  mountCards(box, TABS, [...SKY_CARDS, ...CALENDAR_CARDS, ...CLOCK_CARDS], { more: timeLinks });
