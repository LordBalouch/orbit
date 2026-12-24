/* ORBIT, level 4: the parts of the panel in the same four groups as on levels 2 and 3 (what to
   look at, what to try, the history, and the facts), sorted by the start of the heading in
   Norwegian and English; anything not named here is a fact. */

const SEE =
  /^(De nærmeste store|The nearest big ones|Følgesvennene|The companions|Hvem kommer mot oss|Who is coming towards us|Hopene|The clusters|Stemmegaffelen|The tuning fork|Du er her|You are here|Himmelen fra|The sky from|Lokalgruppen|The Local Group|Bilder og film|Pictures and films|Synlig mot infrarødt|Visible against infrared|Solas bølgende bane|The Sun's wavy path|Stjernestrømmer|Star streams|Melkeveien i hånda|The Milky Way in your hand|Fermi-boblene|The Fermi bubbles|Nattehimmelen|The night sky|Sentrum sett fra|The centre seen from|Lysforurensning|Light pollution|Hør galaksen|Listen to the galaxy|Gaia-himmelen|The Gaia sky)/;
const TRY =
  /^(Mål Hubbles lov selv|Measure Hubble's law yourself|Spol utvidelsen|Rewind the expansion|Rotasjonskurven|The rotation curve|Det galaktiske året|The galactic year|Kollider|Collide|Mål avstanden|Measure the distance|Vei en galakse|Weigh a galaxy|Bygg en galakse|Build a galaxy|Mørk materie-briller|Dark matter glasses|Tell galaksene|Count the galaxies|Spiralarmer|Spiral arms|Spektroskopet|The spectroscope|Bygg en radioantenne|Build a radio antenna|Kast en stjerne ut|Throw a star out|Galakser uten mørk materie|Galaxies without dark matter|Vognhjulgalaksen|The Cartwheel Galaxy|Pulsarkartet|The pulsar map|Støvet som skjuler|The dust that hides|Raske radioglimt|Fast radio bursts|Supernovatelleren|The supernova counter|Galaksens beboelige sone|The galactic habitable zone|Den store magellanske skyen drar|The Large Magellanic Cloud pulls)/;
const HISTORY =
  /^(Historien|The story|Den store debatten|The Great Debate|Leavitt og Hubble|Leavitt and Hubble|Galaksene i den rekkefølgen|The galaxies in the order|Hubble Deep Field|Gaia-Enceladus|Messiers liste|Messier's list|Fra Galileo til Gaia|From Galileo to Gaia|Jernet i blodet|The iron in your blood|Melkeveiens historie som|The Milky Way's history as|Navnene på Melkeveien|The names of the Milky Way|Metusalem-stjerna|The Methuselah star)/;

/** The group of a part by its short name: see, try, history or facts. */
export function galaxyGroupOf(name: string): string {
  if (SEE.test(name)) return "see";
  if (TRY.test(name)) return "try";
  if (HISTORY.test(name)) return "history";
  return "facts";
}
