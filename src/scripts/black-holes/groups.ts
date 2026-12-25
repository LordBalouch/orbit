/* ORBIT, black holes: the parts of the panel in the same four groups as on the levels (what to
   look at, what to try, the history, and the facts), sorted by the start of the heading in
   Norwegian and English; anything not named here is a fact. */

const SEE =
  /^(Kommer nærmest|Come closest|M87\* ved siden av Sgr A\*|M87\* beside Sgr A\*|Sgr A\* blusser|Sgr A\* flares|Hull og galakse vokser sammen|Hole and galaxy grow together|Hør signalet|Hear the signal|Kjente kollisjoner|Famous mergers|Massegapene|The mass gaps|Bølgene fra pulsarene|The waves from the pulsars|Arealregelen|The area law)/;
const TRY =
  /^(Kast noe inn|Throw something in|Gjør det om til et svart hull|Turn it into a black hole|Baner nær hullet|Orbits near the hole|En stjerne blir revet i stykker|A star torn apart|Lag din egen kollisjon|Make your own merger|Et hull som spinner|A spinning hole|Skyt en lysstråle|Shoot a ray of light|Fra stjerne til rest|From star to remnant|Vei et svart hull|Weigh a black hole|Kraftverket|The power plant|Hvordan rakk de å bli så store|How did they grow so big so fast|Fortere enn lyset|Faster than light|Et teleskop like stort som jorda|A telescope as big as the Earth)/;
const HISTORY =
  /^(Historien|The story|Fra mørk stjerne til bilde|From dark star to picture|Michells mørke stjerne|Michell's dark star)/;

/** The group of a part by its short name: see, try, history or facts. */
export function holeGroupOf(name: string): string {
  if (SEE.test(name)) return "see";
  if (TRY.test(name)) return "try";
  if (HISTORY.test(name)) return "history";
  return "facts";
}
