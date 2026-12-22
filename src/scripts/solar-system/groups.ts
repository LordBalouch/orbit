/* ORBIT, level 2: the parts of the panel sorted into four groups, so the panel shows less at
   a time: what to look at, what to try, the history, and the facts. Sorted by the start of
   the heading, in Norwegian and English; anything not named here is a fact. */

import { tr } from "../shared/language.ts";

const SEE =
  /^(Hvem er hvor|Who is where|Planetmøter|Planets meeting|Besøkende|Visitors|Kometer nå|Comets now|Ytterst ute|The far edges|Stjerneskudd|Shooting stars|Månene|The moons|Skygger på|Shadows on|Sett fra jorda|Seen from Earth|Best å se|Best seen|Gjennom kikkerten|Through the eyepiece|Stå der|Stand there|Lagrange|The Lagrange|Romsonder ved|Spacecraft at|Landingsstedene|The landing sites|Lyden der|The sound of it|Sola vugger|The Sun wobbles|Foran sola|In front of the Sun|Følg en lysstråle|Follow a beam|Deep Space Network|James Webb|De ferskeste|The newest|Bilder og film|Pictures and films|Været|The weather|Ruta så langt|The route so far|Neste stup|Next dive|Nærpasseringer|Close approaches|Snurr med Jupiter|Turn with Jupiter|Jordas følgesvenn|The Earth's companion)/;
const TRY =
  /^(Kast en stein|Throw a stone|Dra planetene|Drag the planets|Lag din egen|Make your own|Solsystemets musikk|The music of|Krymp|Shrink|Hva veier du|What would you weigh|Linjal|Ruler|Gravitasjonsslynge|Gravity assist|Hva om|What if|Roche|The Roche|Reis dit|Getting there|Solas framtid|The Sun's future)/;
const HISTORY =
  /^(Slik trodde|How people thought|Hvordan solsystemet|How the solar system|Oppdaget i rekkefølge|Found in order|Historiene|The stories|Alle sondene|All the spacecraft|Kalenderen|The calendar)/;

/** The group of a part by its short name: see, try, history or facts. */
export function groupOf(name: string): string {
  if (SEE.test(name)) return "see";
  if (TRY.test(name)) return "try";
  if (HISTORY.test(name)) return "history";
  return "facts";
}

export const groupTabs = (): readonly (readonly [string, string])[] => [
  ["see", tr("Se", "Look")],
  ["try", tr("Prøv selv", "Try it")],
  ["history", tr("Historie", "History")],
  ["facts", tr("Fakta", "Facts")],
];
