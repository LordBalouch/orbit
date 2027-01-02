/* ORBIT, theme: theories. The cards are split into five tabs, and the address says which one
   is open: #view=gravity, or the name of a card (#hubble, or an old one like #morkmaterie; see
   tabFromHash in shared/card-page.ts). */

import { tr } from "../shared/language.ts";

export type Group = "universe" | "gravity" | "meaning" | "life" | "overview";

export const GROUPS: readonly { key: Group; label: string }[] = [
  { key: "universe", label: tr("Universet", "The universe") },
  { key: "gravity", label: tr("Tyngde og materie", "Gravity and matter") },
  { key: "meaning", label: tr("Tolkninger", "Interpretations") },
  { key: "life", label: tr("Liv", "Life") },
  { key: "overview", label: tr("Oversikt", "Overview") },
];
