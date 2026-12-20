/* ORBIT, level 1: the words the Earth's data leaves to the page. The data has codes and English
   names; the Norwegian and English texts for the groups, the events and the owners are here. */

import { EN, tr } from "../shared/language.ts";

/** The four colours on the globe, by the `group` index in objects.json. */
export const GROUPS = [
  tr("Starlink", "Starlink"),
  tr("Andre bredbåndssvermer", "Other broadband swarms"),
  tr("Navigasjon", "Navigation"),
  tr("Øvrige aktive", "Other active"),
];

export type EventKey = "fengyun" | "collision" | "kosmos1408";

/** The three events that filled the orbits with debris, in the order they happened. */
export const EVENTS: EventKey[] = ["fengyun", "collision", "kosmos1408"];

export const EVENT_WORDS: Record<EventKey, { name: string; text: string }> = {
  fengyun: {
    name: tr("Antisatellittest 2007", "Anti-satellite test 2007"),
    text: tr(
      "Kina skjøt ned sin egen værsatellitt Fengyun-1C med et missil, omtrent 865 km over bakken. Det er den største enkelthendelsen som har laget rusk i bane.",
      "China shot down its own weather satellite Fengyun-1C with a missile, about 865 km above the ground. It is the largest single event to have made debris in orbit.",
    ),
  },
  collision: {
    name: tr("Kollisjonen 2009", "The 2009 collision"),
    text: tr(
      "Den amerikanske kommunikasjonssatellitten Iridium 33 og den nedlagte russiske Kosmos 2251 traff hverandre omtrent 790 km over Sibir. Det var første gang to satellitter kolliderte ved et uhell.",
      "The American communications satellite Iridium 33 and the defunct Russian Kosmos 2251 hit each other about 790 km above Siberia. It was the first time two satellites collided by accident.",
    ),
  },
  kosmos1408: {
    name: tr("Antisatellittest 2021", "Anti-satellite test 2021"),
    text: tr(
      "Russland skjøt ned sin egen nedlagte satellitt Kosmos 1408, omtrent 480 km over bakken. Banen var så lav at det meste av ruskene har falt ned igjen.",
      "Russia shot down its own defunct satellite Kosmos 1408, about 480 km above the ground. The orbit was so low that most of the debris has fallen back down.",
    ),
  },
};

/** The owners most objects belong to, in Norwegian. The data has the English names. */
const OWNER_NO: Record<string, string> = {
  US: "USA",
  PRC: "Kina",
  CIS: "Sovjetunionen / Russland",
  UK: "Storbritannia",
  FR: "Frankrike",
  JPN: "Japan",
  IND: "India",
  ESA: "Den europeiske romfartsorganisasjonen (ESA)",
  NOR: "Norge",
  GER: "Tyskland",
  IT: "Italia",
  CA: "Canada",
  SPN: "Spania",
  ISS: "Den internasjonale romstasjonen",
  SKOR: "Sør-Korea",
  ISRA: "Israel",
  AUS: "Australia",
  SWED: "Sverige",
  FIN: "Finland",
  DEN: "Danmark",
  NETH: "Nederland",
  BRAZ: "Brasil",
  ARGN: "Argentina",
  TURK: "Tyrkia",
  UAE: "De forente arabiske emirater",
  SAUD: "Saudi-Arabia",
  SWTZ: "Sveits",
  LUXE: "Luxembourg",
  LTU: "Litauen",
  TBD: "Ikke fastsatt ennå",
  ROC: "Taiwan",
  GREC: "Hellas",
  ITSO: "Intelsat",
  EUTE: "Eutelsat",
  O3B: "O3b (SES)",
  POL: "Polen",
  MEX: "Mexico",
  INDO: "Indonesia",
};

/** Owner names by code in the page's language, from the English names in meta.json. */
export function ownerNames(english: Record<string, string>): Record<string, string> {
  return EN ? english : { ...english, ...OWNER_NO };
}

/** A constellation's name; the data calls the space stations "Space stations". */
export const familyName = (family: string) =>
  family === "Space stations" ? tr("Romstasjoner", "Space stations") : family;
