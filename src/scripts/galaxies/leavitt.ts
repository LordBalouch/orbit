/* ORBIT level 4: «Leavitt og Hubble». From Henrietta Leavitt's variable stars in 1908 to the
   Hubble tension: a slider through the years, with what was found that year, how far away
   Andromeda was thought to be, and the Hubble constant of the day. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
type Two = [string, string];

export const FIRST = 1908;
export const LAST = 2025;

export const EVENTS: { year: number; text: Two }[] = [
  {
    year: 1908,
    text: [
      "Henrietta Leavitt, en av «datamaskinene» på Harvard, publiserer 1 777 variable stjerner i Magellanskyene. Hun legger merke til at de lyssterke blinker langsommere.",
      "Henrietta Leavitt, one of the «computers» at Harvard, publishes 1,777 variable stars in the Magellanic Clouds. She notices that the bright ones blink more slowly.",
    ],
  },
  {
    year: 1912,
    text: [
      "Loven: 25 cefeider i Den lille magellanske sky. Alle er omtrent like langt unna, så perioden forteller hvor sterkt de egentlig lyser.",
      "The law: 25 Cepheids in the Small Magellanic Cloud. All are about as far away, so the period tells how strongly they really shine.",
    ],
  },
  {
    year: 1913,
    text: [
      "Hertzsprung kalibrerer loven med cefeider i Melkeveien og regner ut avstanden til Den lille magellanske sky. Den blir altfor kort: ingen visste om støvet.",
      "Hertzsprung calibrates the law with Cepheids in the Milky Way and works out the distance to the Small Magellanic Cloud. It comes out far too short: nobody knew about the dust.",
    ],
  },
  {
    year: 1921,
    text: [
      "Leavitt dør av kreft, 53 år gammel. Hun får aldri vite hva loven hennes skal brukes til.",
      "Leavitt dies of cancer, aged 53. She never learns what her law will be used for.",
    ],
  },
  {
    year: 1923,
    text: [
      "6. oktober: Edwin Hubble finner en stjerne i Andromeda på en fotoplate fra Mount Wilson. Han trodde det var en nova og skrev «N», men krysset det ut og skrev «VAR!»: en cefeide.",
      "6 October: Edwin Hubble finds a star in Andromeda on a photographic plate from Mount Wilson. He thought it a nova and wrote «N», but crossed it out and wrote «VAR!»: a Cepheid.",
    ],
  },
  {
    year: 1925,
    text: [
      "1. januar: resultatet leses opp i American Astronomical Society. Andromeda er en egen galakse, langt utenfor Melkeveien. Universet ble mye større den dagen.",
      "1 January: the result is read out at the American Astronomical Society. Andromeda is a galaxy of its own, far outside the Milky Way. The universe got much bigger that day.",
    ],
  },
  {
    year: 1929,
    text: [
      "Hubbles lov: jo lenger unna en galakse er, jo fortere fjerner den seg. Lemaître hadde funnet det samme i 1927, i et belgisk tidsskrift få leste.",
      "Hubble's law: the further away a galaxy is, the faster it moves away. Lemaître had found the same in 1927, in a Belgian journal few read.",
    ],
  },
  {
    year: 1952,
    text: [
      "Walter Baade finner at det finnes to slags cefeider, og at loven var kalibrert på feil slags. Alle avstander dobles.",
      "Walter Baade finds that there are two kinds of Cepheids, and that the law had been calibrated on the wrong kind. All distances double.",
    ],
  },
  {
    year: 1958,
    text: [
      "Allan Sandage, Hubbles elev, finner at også det Hubble trodde var stjerner, var gasskyer. Hubble-konstanten faller til 75.",
      "Allan Sandage, Hubble's student, finds that some of what Hubble took for stars were gas clouds. The Hubble constant falls to 75.",
    ],
  },
  {
    year: 1990,
    text: [
      "Hubble-teleskopet skytes opp, oppkalt etter ham. Ett av hovedmålene: finne cefeider i Virgohopen.",
      "The Hubble Space Telescope is launched, named after him. One of its main aims: find Cepheids in the Virgo Cluster.",
    ],
  },
  {
    year: 2001,
    text: [
      "Nøkkelprosjektet er ferdig: 800 cefeider i 18 galakser gir 72 km/s per megaparsec.",
      "The Key Project is done: 800 Cepheids in 18 galaxies give 72 km/s per megaparsec.",
    ],
  },
  {
    year: 2019,
    text: [
      "Hubble-spenningen: cefeidene gir 73, bakgrunnsstrålingen gir 67. Forskjellen er for stor til å være tilfeldig.",
      "The Hubble tension: the Cepheids give 73, the background radiation gives 67. The difference is too big to be chance.",
    ],
  },
];

/** The newest event up to a year. */
export function eventIn(year: number) {
  let found = EVENTS[0];
  for (const e of EVENTS) if (e.year <= year) found = e;
  return found;
}

/** How far away Andromeda was thought to be, in light years (0: a cloud in the Milky Way). */
export function andromedaThen(year: number): number {
  if (year < 1925) return 0;
  if (year < 1952) return 900_000;
  if (year < 1990) return 2_000_000;
  return 2_500_000;
}

/** The Hubble constant of the day, km/s per Mpc (0: not known). */
export function hubbleThen(year: number): string {
  if (year < 1929) return "";
  if (year < 1952) return "500";
  if (year < 1958) return "250";
  if (year < 2001) return "50–100";
  if (year < 2019) return "72";
  return "67–73";
}

/** The part that changes with the slider. */
export function leavittOut(year: number): string {
  const e = eventIn(year);
  const a = andromedaThen(year);
  const h = hubbleThen(year);
  return `<table class="travel">
    <tr><td>${tr("Året", "The year")}</td><td>${year}</td></tr>
    <tr><td>${tr("Andromeda er", "Andromeda is")}</td><td>${a ? `${fmt.format(a)} ${tr("lysår unna", "light years away")}` : tr("en sky i Melkeveien?", "a cloud in the Milky Way?")}</td></tr>
    <tr><td>${tr("Hubble-konstanten", "The Hubble constant")}</td><td>${h ? `${h} km/s/Mpc` : tr("ukjent", "unknown")}</td></tr></table>
    <p class="note"><strong>${e.year}.</strong> ${tr(e.text[0], e.text[1])}</p>`;
}

/** The box. */
export function leavittHtml(year: number): string {
  return `<div class="kicker spaced">${tr("Leavitt og Hubble", "Leavitt and Hubble")}</div>
    <p class="muted">${tr(
      "Henrietta Leavitt fant målestokken, Edwin Hubble brukte den. Dra gjennom årene og se universet vokse.",
      "Henrietta Leavitt found the yardstick, Edwin Hubble used it. Drag through the years and watch the universe grow.",
    )}</p>
    <label class="roche-slider"><span>${tr("Året", "The year")}</span><input type="range" min="${FIRST}" max="${LAST}" step="1" data-leavitt value="${year}"/></label>
    <div data-leavitt-out>${leavittOut(year)}</div>`;
}
