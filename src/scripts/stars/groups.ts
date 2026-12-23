/* ORBIT, level 3: the parts of the panel in the same four groups as on level 2 (what to look
   at, what to try, the history, and the facts), sorted by the start of the heading in Norwegian
   and English; anything not named here is a fact. */

const SEE =
  /^(Hvem kommer nær sola|Who comes close to the Sun|Nærmeste nabo gjennom tiden|The nearest neighbour through time|Sola på reise|The Sun on its way|Stjernebildet er en illusjon|A constellation is an illusion|Hva ser de av jorda|What do they see of the Earth|Slik ble den funnet|How it was found|Hvem har hørt oss|Who has heard us)/;
const TRY =
  /^(Livet til en stjerne|The life of a star|Parallaksen|The parallax|Reis hit|Travel here|Stå på en planet|Stand on a planet|Din alder i universet|Your age in the universe)/;
const HISTORY =
  /^(Naboene i den rekkefølgen|The neighbours in the order|Historien|The story|Meldinger sendt|Messages sent)/;

/** The group of a part by its short name: see, try, history or facts. */
export function starGroupOf(name: string): string {
  if (SEE.test(name)) return "see";
  if (TRY.test(name)) return "try";
  if (HISTORY.test(name)) return "history";
  return "facts";
}
