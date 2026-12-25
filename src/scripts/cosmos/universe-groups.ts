/* ORBIT, level 6: the parts of the panel in the same four groups as on the other levels (what to
   look at, what to try, the history, and the facts), sorted by the start of the heading in
   Norwegian and English; anything not named here is a fact. */

const SEE =
  /^(Landemerker|Landmarks|En perfekt svart kropp|Skogen foran kvasarene|Et sandkorn på armlengdes avstand|Den mørke tidsalderen og de første stjernene|The dark ages and the first stars|A grain of sand at arm's length|The forest in front of the quasars|A perfect black body|Supernovaene som avslørte akselerasjonen|The supernovae that revealed the acceleration)/;
const TRY =
  /^(Reis bakover i rødforskyvning|Travel back in redshift|Grensen vi aldri når|The border we never reach|Framtida|The future|Fjerne galakser ser større ut|Tiden går saktere der ute|Time runs slower out there|De tre første minuttene|Standardlinjalen|Inflasjonen og horisontproblemet|Inflation and the horizon problem|The standard ruler|The first three minutes|Far galaxies look bigger|Lag ditt eget univers|Make your own universe|Flekkene i bakgrunnsstrålingen|The spots in the background radiation)/;
const HISTORY =
  /^(Historien|The story|Hvorfor er natta mørk|Why is the night dark|Støyen i hornantennen|Slik fant vi ut av universet|How we worked out the universe|The noise in the horn antenna)/;

/** The group of a part by its short name: see, try, history or facts. */
export function universeGroupOf(name: string): string {
  if (SEE.test(name)) return "see";
  if (TRY.test(name)) return "try";
  if (HISTORY.test(name)) return "history";
  return "facts";
}
