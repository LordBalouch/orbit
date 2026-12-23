/* ORBIT level 4: «Stjernefødsel nå». How fast galaxies make stars today, and a counter of the
   stars born in the observable universe since the page was opened. Star formation in suns per
   year: the Milky Way 1.65 (Licquia & Newman 2015), Andromeda 0.35 (Rahmani et al. 2016), the
   Large Magellanic Cloud 0.2 (Harris & Zaritsky 2009), the Cigar Galaxy M82 about 10 and the
   Antennae about 20. A new star weighs half a sun on average. The universe: 0.015 suns per year
   per Mpc³ today (Madau & Dickinson 2014), over the observable universe, 46.5 billion light
   years out, counted as if all of it were as it is here now. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const MEAN_STAR = 0.5; // suns
const YEAR_S = 3.15576e7;
const DENSITY = 0.015; // suns per year per Mpc³
const RADIUS_MPC = 14_260;

/** New stars per second in the observable universe. */
export const UNIVERSE_PER_SECOND =
  (DENSITY * (4 / 3) * Math.PI * Math.pow(RADIUS_MPC, 3)) / MEAN_STAR / YEAR_S;

type Two = [string, string];

export const MAKERS: { name: Two; sfr: number; about: Two }[] = [
  {
    name: ["Melkeveien", "The Milky Way"],
    sfr: 1.65,
    about: [
      "En rolig spiral. De fleste nye stjernene er små røde dverger.",
      "A calm spiral. Most new stars are small red dwarfs.",
    ],
  },
  {
    name: ["Andromeda", "Andromeda"],
    sfr: 0.35,
    about: [
      "Større enn Melkeveien, men har nesten sluttet å lage stjerner. Gassen er brukt opp.",
      "Bigger than the Milky Way, but has almost stopped making stars. The gas is used up.",
    ],
  },
  {
    name: ["Den store magellanske sky", "The Large Magellanic Cloud"],
    sfr: 0.2,
    about: [
      "Liten, men med Taranteltåken, den største stjernefabrikken i Lokalgruppen.",
      "Small, but with the Tarantula Nebula, the biggest star factory in the Local Group.",
    ],
  },
  {
    name: ["Sigargalaksen M82", "The Cigar Galaxy M82"],
    sfr: 10,
    about: [
      "En stjerneeksplosjon: naboen Bodes galakse strøk forbi og presset gassen sammen. Vinden fra de nye stjernene blåser gass ut av galaksen.",
      "A starburst: its neighbour Bode's Galaxy passed by and squeezed the gas. The wind from the new stars blows gas out of the galaxy.",
    ],
  },
  {
    name: ["Antennene", "The Antennae"],
    sfr: 20,
    about: [
      "To galakser midt i en kollisjon, slik Toomre regnet ut. Tusenvis av nye stjernehoper.",
      "Two galaxies in the middle of a collision, as Toomre worked out. Thousands of new star clusters.",
    ],
  },
];

/** Days between new stars in a galaxy making SFR suns a year. */
const daysPerStar = (sfr: number): number => (365.25 * MEAN_STAR) / sfr;

/** The counter text, S seconds after opening. */
export function starbirthCount(seconds: number): string {
  return fmt.format(Math.floor(seconds * UNIVERSE_PER_SECOND));
}

/** The part that changes with the buttons. */
export function starbirthOut(k: number): string {
  const m = MAKERS[k];
  const days = daysPerStar(m.sfr);
  return `<table class="travel">
    <tr><td>${tr("Nye stjerner", "New stars")}</td><td>${fmt1.format(m.sfr)} ${tr("solmasser i året", "suns a year")}</td></tr>
    <tr><td>${tr("Det blir", "That is")}</td><td>${fmt1.format(m.sfr / MEAN_STAR)} ${tr("stjerner i året", "stars a year")}</td></tr>
    <tr><td>${tr("En ny stjerne", "A new star")}</td><td>${tr(`hver ${fmt.format(days)}. dag`, `every ${fmt.format(days)} days`)}</td></tr></table>
    <p class="note">${tr(m.about[0], m.about[1])}</p>`;
}

/** The box. */
export function starbirthHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Stjernefødsel nå", "Star birth now")}</div>
    <p class="muted">${tr(
      "Siden du åpnet siden har universet laget",
      "Since you opened the page the universe has made",
    )} <strong data-starbirth-count>0</strong> ${tr("nye stjerner", "new stars")}: ${tr(`rundt ${fmt.format(Math.round(UNIVERSE_PER_SECOND / 1000) * 1000)} i sekundet.`, `around ${fmt.format(Math.round(UNIVERSE_PER_SECOND / 1000) * 1000)} a second.`)}</p>
    <div class="row life-presets">${MAKERS.map((m, j) => `<button type="button" class="btn ghost" data-act="starbirth" data-k="${j}" aria-pressed="${j === k}">${tr(m.name[0], m.name[1])}</button>`).join("")}</div>
    <div data-starbirth-out>${starbirthOut(k)}</div>
    <p class="note">${tr(
      "For 10 milliarder år siden laget universet ti ganger så mange stjerner. Nå går det nedover, fordi gassen brukes opp. Tallet for hele universet er regnet som om alt var som her og nå (Madau og Dickinson 2014), og en ny stjerne veier i snitt en halv sol.",
      "10 billion years ago the universe made ten times as many stars. Now it is slowing, because the gas is being used up. The number for the whole universe is counted as if everything were as it is here and now (Madau and Dickinson 2014), and a new star weighs half a sun on average.",
    )}</p>`;
}
