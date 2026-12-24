/* ORBIT level 4: «Gaia-himmelen». Four all-sky maps from Gaia's third data release (June 2022),
   cut out of ESA's collage «Gaia: Exploring the multi-dimensional Milky Way» and shrunk; ESA/Gaia/
   DPAC, CC BY-SA 3.0 IGO, so the cut-outs carry the same licence. Each map shows the whole sky in
   galactic coordinates, the centre of the Milky Way in the middle and its plane along the middle
   line: radial velocities for more than 30 million objects, the same with the motion across the
   sky for about 26 million stars, the interstellar dust from how starlight is dimmed and
   reddened, and the metals in the stars. */

import { tr } from "../shared/language.ts";

const MAPS: { file: string; no: string; en: string; textNo: string; textEn: string }[] = [
  {
    file: "gaia-velocity.jpg",
    no: "Fart mot oss",
    en: "Speed towards us",
    textNo:
      "Fart rett mot oss eller bort fra oss for over 30 millioner stjerner. Lyst går bort, mørkt kommer mot oss. Skiva roterer, så to felter på hver side av sentrum går hver sin vei. De to lyse flekkene nede til høyre er Magellanske skyer, som fjerner seg fort.",
    textEn:
      "Speed straight towards us or away from us for over 30 million stars. Bright is going away, dark coming towards us. The disc rotates, so two patches either side of the centre go opposite ways. The two bright spots lower right are the Magellanic Clouds, moving away fast.",
  },
  {
    file: "gaia-motion.jpg",
    no: "Bevegelse",
    en: "Motion",
    textNo:
      "Samme fart for rundt 26 millioner stjerner, rødt bort og blått mot oss, og strekene viser hvordan stjernene glir over himmelen. Virvlene kommer av at sola selv er på vei rundt sentrum.",
    textEn:
      "The same speed for about 26 million stars, red away and blue towards us, and the streaks show how the stars glide across the sky. The swirls come from the Sun itself travelling round the centre.",
  },
  {
    file: "gaia-dust.jpg",
    no: "Støv",
    en: "Dust",
    textNo:
      "Støvet mellom stjernene, målt ut fra hvor mye stjernelyset blir dempet og rødere. Det ligger i et tynt, fillete lag langs skiva, det samme som skjuler sentrum.",
    textEn:
      "The dust between the stars, measured from how much starlight is dimmed and reddened. It lies in a thin, ragged layer along the disc, the same that hides the centre.",
  },
  {
    file: "gaia-metals.jpg",
    no: "Metaller",
    en: "Metals",
    textNo:
      "Hvor mye tunge grunnstoffer stjernene har. Rødt er mest. Unge stjerner i den tynne skiva er rikest, de eldre over og under er fattigere, for de ble født før så mange stjerner hadde rukket å lage metaller.",
    textEn:
      "How much heavy elements the stars have. Red is most. Young stars in the thin disc are richest, the older ones above and below are poorer, as they were born before so many stars had made metals.",
  },
];

/** How many maps there are. */
export const MAP_COUNT = MAPS.length;

/** The part that changes with the map. */
export function gaiaOut(k: number): string {
  const m = MAPS[k];
  return `<img class="gaia-map" src="img/galaxies/${m.file}" alt="${tr(m.no, m.en)}" width="1000" height="505" loading="lazy"/>
    <p>${tr(m.textNo, m.textEn)}</p>`;
}

/** The box. */
export function gaiaHtml(k: number): string {
  const buttons = MAPS.map(
    (m, i) =>
      `<button type="button" class="btn" data-act="gaia-map" data-k="${i}" aria-pressed="${i === k}">${tr(m.no, m.en)}</button>`,
  ).join("");
  return `<div class="kicker spaced">${tr("Gaia-himmelen", "The Gaia sky")}</div>
    <p class="muted">${tr(
      "Romteleskopet Gaia har målt plassen, farten og fargen til nesten to milliarder stjerner. Her er hele himmelen fra innsiden av Melkeveien, med sentrum i midten og skiva langs midtlinja, sett på fire måter.",
      "The Gaia space telescope has measured the position, speed and colour of almost two billion stars. Here is the whole sky from inside the Milky Way, the centre in the middle and the disc along the middle line, seen four ways.",
    )}</p>
    <div class="row life-presets">${buttons}</div>
    <div data-gaia-out>${gaiaOut(k)}</div>
    <p class="note">${tr("Kart", "Maps")}: ESA/Gaia/DPAC, <a href="https://creativecommons.org/licenses/by-sa/3.0/igo/" rel="noopener" target="_blank">CC BY-SA 3.0 IGO</a>. ${tr(
      "Klippet ut og forminsket fra ESAs collage",
      "Cut out and shrunk from ESA's collage",
    )} <a href="https://www.esa.int/ESA_Multimedia/Images/2022/06/Gaia_Exploring_the_multi-dimensional_Milky_Way" rel="noopener" target="_blank">«Gaia: Exploring the multi-dimensional Milky Way»</a> (2022).</p>`;
}
