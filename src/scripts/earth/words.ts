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

export const GROUP_COLORS = ["#22d3ee", "#a78bfa", "#f59e0b", "#cbd5e1"];
/* «Svermer»: the big constellations, each in its own colour, and the rest of the geostationary
   belt. [family in the data, colour, owner, what it is for]. */
export type Family = [family: string, color: string, owner: string, about: [string, string]];
export const FAMS: Family[] = [
  [
    "Starlink",
    "#22d3ee",
    "SpaceX (USA)",
    [
      "Internett fra lav bane, til hjem, skip, fly og telefoner.",
      "Internet from low orbit, for homes, ships, planes and phones.",
    ],
  ],
  [
    "OneWeb",
    "#a78bfa",
    "Eutelsat (UK/FR)",
    [
      "Internett fra lav bane, mest til bedrifter, fly og skip.",
      "Internet from low orbit, mostly for businesses, planes and ships.",
    ],
  ],
  [
    "Kuiper",
    "#f472b6",
    "Amazon (USA)",
    ["Internett fra lav bane, under oppbygging.", "Internet from low orbit, being built."],
  ],
  [
    "Qianfan",
    "#fb7185",
    "Shanghai Spacesail (CN)",
    [
      "Kinesisk internett fra lav bane, under oppbygging.",
      "Chinese internet from low orbit, being built.",
    ],
  ],
  [
    "Guowang",
    "#f97316",
    "China SatNet (CN)",
    [
      "Kinas statlige internettsverm, under oppbygging.",
      "China's state internet constellation, being built.",
    ],
  ],
  [
    "Iridium",
    "#34d399",
    "Iridium (USA)",
    [
      "Satellittelefon over hele jorda, også polene.",
      "Satellite phones all over the Earth, the poles too.",
    ],
  ],
  [
    "Globalstar",
    "#a3e635",
    "Globalstar (USA)",
    [
      "Satellittelefon og nødmeldinger fra mobiltelefoner.",
      "Satellite phones and emergency texts from mobile phones.",
    ],
  ],
  [
    "GPS",
    "#facc15",
    "US Space Force",
    ["Navigasjon: den første og mest brukte.", "Navigation: the first and most used."],
  ],
  ["GLONASS", "#ef4444", "Roskosmos (RU)", ["Russisk navigasjon.", "Russian navigation."]],
  [
    "Galileo",
    "#60a5fa",
    "EU",
    [
      "Europeisk navigasjon, den mest nøyaktige for alle.",
      "European navigation, the most accurate open to all.",
    ],
  ],
  [
    "BeiDou",
    "#c084fc",
    "CNSA (CN)",
    [
      "Kinesisk navigasjon, også i geostasjonær bane.",
      "Chinese navigation, also in geostationary orbit.",
    ],
  ],
];
export const GEO_COLOR = "#fde68a";
export const MEET_A = "#22d3ee";
export const MEET_B = "#f59e0b";
export const EVENT_COLORS: Record<EventKey, string> = {
  fengyun: "#fb7185",
  collision: "#f59e0b",
  kosmos1408: "#a78bfa",
};
export const DIM = "#475569";
export const NOR_COLOR = "#fbbf24";
export const TYPE_NAMES: Record<string, string> = EN
  ? { PAY: "Satellite", "R/B": "Rocket body", DEB: "Debris", UNK: "Unknown" }
  : { PAY: "Satellitt", "R/B": "Rakettrinn", DEB: "Rusk", UNK: "Ukjent" };
export const ORBIT_NAMES: Record<string, string> = EN
  ? {
      LEO: "Low Earth orbit (LEO)",
      MEO: "Medium Earth orbit (MEO)",
      GEO: "Geostationary orbit (GEO)",
      HEO: "Highly elliptical orbit (HEO)",
    }
  : {
      LEO: "Lav jordbane (LEO)",
      MEO: "Middels jordbane (MEO)",
      GEO: "Geostasjonær bane (GEO)",
      HEO: "Svært avlang bane (HEO)",
    };
// The article about a whole constellation, for members without their own.
export const FAMILY_WIKI: Record<string, string> = {
  Starlink: "Starlink",
  OneWeb: "OneWeb",
  Kuiper: "Project_Kuiper",
  Qianfan: "Qianfan",
  Guowang: "Guowang",
  Iridium: "Iridium_satellite_constellation",
  Globalstar: "Globalstar",
  Orbcomm: "Orbcomm",
  GPS: "Global_Positioning_System",
  GLONASS: "GLONASS",
  Galileo: "Galileo_(satellite_navigation)",
  BeiDou: "BeiDou",
  NavIC: "Indian_Regional_Navigation_Satellite_System",
  QZSS: "Quasi-Zenith_Satellite_System",
  Planet: "Planet_Labs",
  Spire: "Spire_Global",
  Yaogan: "Yaogan",
};
export const EVENT_WIKI: Record<EventKey, string> = {
  fengyun: "2007_Chinese_anti-satellite_missile_test",
  collision: "2009_satellite_collision",
  kosmos1408: "2021_Russian_anti-satellite_missile_test",
};
/** A place to see the sky from. */
export interface Observer {
  lat: number;
  lon: number;
  name: string;
}
export const OSLO: Observer = { lat: 59.91, lon: 10.75, name: "Oslo" };
export const WARPS = [0, 1, 10, 100, 1000];
