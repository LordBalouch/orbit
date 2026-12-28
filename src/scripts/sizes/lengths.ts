/* ORBIT, theme: sizes. About lengths: what a metre is, the units from the Planck length to the
   gigaparsec, and the ladders of methods that reach down to the smallest things and out to the
   edge of the universe. Each unit and rung is a button that zooms the row to it. */

import { tr } from "../shared/language.ts";
import { sizeText } from "./things.ts";

const LIGHT_YEAR = 9.4607e15; // m
const PARSEC = 3.0857e16; // m

/** One step in the history of the metre: the year, then the text in Norwegian and English. */
const METRE: readonly (readonly [string, string, string])[] = [
  [
    "1793",
    "En timilliondel av avstanden fra Nordpolen til ekvator, gjennom Paris.",
    "One ten-millionth of the distance from the North Pole to the equator, through Paris.",
  ],
  [
    "1889",
    "Avstanden mellom to streker på en stang av platina og iridium i et hvelv utenfor Paris.",
    "The distance between two lines on a bar of platinum and iridium in a vault outside Paris.",
  ],
  [
    "1960",
    "1 650 763,73 bølgelengder av det oransje lyset fra krypton-86.",
    "1,650,763.73 wavelengths of the orange light from krypton-86.",
  ],
  [
    "1983",
    "Strekningen lyset går i tomt rom på 1/299 792 458 sekund. Lyshastigheten er dermed nøyaktig 299 792 458 m/s, per definisjon.",
    "The distance light travels in empty space in 1/299,792,458 of a second. The speed of light is therefore exactly 299,792,458 m/s, by definition.",
  ],
];

/** A unit: metres, then name and note in Norwegian and English. */
type Unit = readonly [number, string, string, string, string];

const UNITS: readonly Unit[] = [
  [1.616e-35, "Plancklengden", "The Planck length", "minst mulig?", "smallest possible?"],
  [1e-15, "femtometer (fermi)", "femtometre (fermi)", "et proton", "a proton"],
  [1e-10, "ångström", "ångström", "et atom", "an atom"],
  [1e-9, "nanometer", "nanometre", "fem karbonatomer", "five carbon atoms"],
  [1e-6, "mikrometer", "micrometre", "en bakterie er to", "a bacterium is two"],
  [1e-3, "millimeter", "millimetre", "en loppe er to og en halv", "a flea is two and a half"],
  [1, "meter", "metre", "", ""],
  [1e3, "kilometer", "kilometre", "", ""],
  [1e4, "mil", "Scandinavian mile", "den norske, 10 km", "the Norwegian one, 10 km"],
  [
    1.495978707e11,
    "astronomisk enhet (AU)",
    "astronomical unit (AU)",
    "fra Jorda til sola",
    "from the Earth to the Sun",
  ],
  [LIGHT_YEAR, "lysår", "light year", "lyset på ett år", "light in one year"],
  [
    PARSEC,
    "parsek",
    "parsec",
    "der Jordas bane ser ut som ett buesekund",
    "where the Earth's orbit looks one arcsecond wide",
  ],
  [PARSEC * 1e6, "megaparsek", "megaparsec", "målet for galakser", "the measure for galaxies"],
  [
    PARSEC * 1e9,
    "gigaparsek",
    "gigaparsec",
    "universet er 28 på tvers",
    "the universe is 28 across",
  ],
];

/** A rung on a ladder: how far it reaches in metres, then name and text in Norwegian and English. */
type Rung = readonly [number, string, string, string, string];

const DOWN: readonly Rung[] = [
  [
    1e-4,
    "Øyet",
    "The eye",
    "Et skarpt øye skiller to prikker 0,1 mm fra hverandre på lesavstand.",
    "A sharp eye tells apart two dots 0.1 mm apart at reading distance.",
  ],
  [
    2e-7,
    "Lysmikroskopet",
    "The light microscope",
    "Lysets bølgelengde setter grensen, rundt 0,2 µm (Abbe, 1873). Bakterier og blodlegemer, men ikke virus.",
    "The wavelength of light sets the limit, about 0.2 µm (Abbe, 1873). Bacteria and blood cells, but not viruses.",
  ],
  [
    5e-11,
    "Elektronmikroskopet og røntgen",
    "The electron microscope and X-rays",
    "Elektroner og røntgenstråler har bølgelengder tusenvis av ganger kortere enn lys. De beste ser enkeltatomer, under 0,1 nm.",
    "Electrons and X-rays have wavelengths thousands of times shorter than light. The best see single atoms, below 0.1 nm.",
  ],
  [
    1e-19,
    "Partikkelakseleratorer",
    "Particle accelerators",
    "Jo høyere energi, jo kortere bølgelengde. Kollisjoner i LHC ser ned til rundt 10⁻¹⁹ m.",
    "The higher the energy, the shorter the wavelength. Collisions at the LHC see down to about 10⁻¹⁹ m.",
  ],
  [
    1.616e-35,
    "Bare teori",
    "Only theory",
    "Å se Plancklengden ville kreve så mye energi at den ble et svart hull. Her er det ingen målinger, bare ideer.",
    "Seeing the Planck length would take so much energy that it became a black hole. Here there are no measurements, only ideas.",
  ],
];

const UP: readonly Rung[] = [
  [
    1e13,
    "Radar og laser",
    "Radar and lasers",
    "Send en puls og ta tiden til ekkoet. Månen på millimeteren, planetene, og den astronomiske enheten som resten bygger på.",
    "Send a pulse and time the echo. The Moon to the millimetre, the planets, and the astronomical unit everything else builds on.",
  ],
  [
    1e20,
    "Parallakse",
    "Parallax",
    "Nære stjerner flytter seg litt mot bakgrunnen når Jorda går rundt sola. Hold en finger foran deg og blunk med ett øye av gangen: samme triks. Gaia har målt halvannen milliard stjerner.",
    "Nearby stars shift a little against the background as the Earth goes round the Sun. Hold up a finger and blink one eye at a time: the same trick. Gaia has measured one and a half billion stars.",
  ],
  [
    1e24,
    "Cepheider",
    "Cepheids",
    "Stjerner som pulserer, der perioden gir hvor sterkt de lyser (Henrietta Leavitt, 1912). Hvor svake de ser ut, gir avstanden, ut til rundt 100 millioner lysår.",
    "Pulsing stars whose period gives how bright they really are (Henrietta Leavitt, 1912). How faint they look gives the distance, out to about 100 million light years.",
  ],
  [
    1e26,
    "Type Ia-supernovaer",
    "Type Ia supernovae",
    "Hvite dverger som eksploderer med nesten samme lysstyrke, synlige på milliarder av lysår. Slik fant vi i 1998 at utvidelsen går fortere og fortere.",
    "White dwarfs that explode with almost the same brightness, visible across billions of light years. That is how we found in 1998 that the expansion is speeding up.",
  ],
  [
    8.8e26,
    "Rødforskyvning",
    "Redshift",
    "Lyset strekkes mens rommet utvider seg. Hubbles lov gjør strekket om til avstand, helt ut til gløden fra Big Bang.",
    "Light is stretched as space expands. Hubble's law turns the stretch into distance, all the way out to the glow from the Big Bang.",
  ],
];

const zoomButton = (metres: number, label: string) =>
  `<button type="button" class="link" data-metres="${metres}">${label}</button>`;

const rungs = (list: readonly Rung[], reach: string) =>
  list
    .map(
      ([metres, no, en, textNo, textEn]) =>
        `<li>${zoomButton(metres, `<b>${tr(no, en)}</b>`)} <span class="mono">${reach} ${sizeText(metres)}</span>. ${tr(textNo, textEn)}</li>`,
    )
    .join("");

/** The body of the lengths dialog, as HTML. */
export function lengthsHtml(): string {
  const metre = METRE.map(
    ([year, no, en]) => `<li><b class="mono">${year}</b> ${tr(no, en)}</li>`,
  ).join("");
  const units = UNITS.map(
    ([metres, no, en, noteNo, noteEn]) =>
      `<tr><td>${zoomButton(metres, tr(no, en))}</td><td class="mono">${metres === 1 ? "1 m" : sizeText(metres)}</td><td>${tr(noteNo, noteEn)}</td></tr>`,
  ).join("");
  return `
    <h3>${tr("Hva er en meter?", "What is a metre?")}</h3>
    <ul>${metre}</ul>
    <h3>${tr("Enhetene", "The units")}</h3>
    <table class="sz-units"><tbody>${units}</tbody></table>
    <h3>${tr("Ned: slik ser vi det lille", "Down: how we see the small")}</h3>
    <p class="note">${tr(
      "For å se noe må bølgen du ser med, være mindre enn tingen. Hvert trinn bruker kortere bølger.",
      "To see something, the wave you look with must be smaller than the thing. Each rung uses shorter waves.",
    )}</p>
    <ul>${rungs(DOWN, tr("ned til", "down to"))}</ul>
    <h3>${tr("Opp: avstandsstigen", "Up: the distance ladder")}</h3>
    <p class="note">${tr(
      "Ingen metode når hele veien. Hvert trinn er stilt inn med det forrige, så en feil i radaren følger med helt ut til kanten av universet.",
      "No method reaches all the way. Each rung is set against the one before, so an error in the radar carries all the way out to the edge of the universe.",
    )}</p>
    <ul>${rungs(UP, tr("ut til", "out to"))}</ul>
    <p class="note">${tr(
      "Klikk en enhet eller et trinn for å zoome dit.",
      "Click a unit or a rung to zoom there.",
    )}</p>`;
}

/** The whole ladder along the zoom, smallest first: from and to in metres, the name in
    Norwegian and English. Each range is what the method measures best. */
export const LADDER: readonly (readonly [number, number, string, string])[] = [
  [1e-36, 1e-19, "Bare teori", "Only theory"],
  [1e-19, 5e-11, "Partikkelakseleratorer", "Particle accelerators"],
  [5e-11, 2e-7, "Elektronmikroskop og røntgen", "Electron microscopes and X-rays"],
  [2e-7, 1e-4, "Lysmikroskop", "Light microscopes"],
  [1e-4, 1e7, "Linjal, målebånd og satellitter", "Rulers, tapes and satellites"],
  [1e7, 1e13, "Radar og laser", "Radar and lasers"],
  [1e13, 1e20, "Parallakse", "Parallax"],
  [1e20, 1e24, "Cepheider", "Cepheids"],
  [1e24, 1e26, "Type Ia-supernovaer", "Type Ia supernovae"],
  [1e26, 1e28, "Rødforskyvning", "Redshift"],
];

/** The rung that measures a size, by its index in the ladder. */
export const rungAt = (metres: number): number => {
  const i = LADDER.findIndex(([, to]) => metres < to);
  return i < 0 ? LADDER.length - 1 : i;
};
