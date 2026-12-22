/* ORBIT, level 3: what they see of the Earth now. Light from the Earth takes a year for each
   light year, so someone at a star 65 light years away who looked at us today would see the
   Earth of 65 years ago: 1961, the year Gagarin went to space. Each star is given the latest
   event in a short history that its light has had time to bring. */

import { tr } from "../shared/language.ts";

/** Events on Earth: year (negative before Christ), in Norwegian and English. */
const EVENTS: readonly (readonly [number, string, string])[] = [
  [-3000, "de første steinene reises i Stonehenge", "the first stones are raised at Stonehenge"],
  [-2560, "den store pyramiden i Giza står ferdig", "the Great Pyramid of Giza is finished"],
  [-776, "de første olympiske lekene holdes", "the first Olympic Games are held"],
  [-490, "slaget ved Maraton", "the Battle of Marathon"],
  [-221, "Kina samles under én keiser", "China is united under one emperor"],
  [-44, "Julius Caesar blir drept", "Julius Caesar is killed"],
  [79, "Vesuv begraver Pompeii", "Vesuvius buries Pompeii"],
  [793, "vikingene angriper Lindisfarne", "the Vikings raid Lindisfarne"],
  [1030, "slaget på Stiklestad", "the Battle of Stiklestad"],
  [1066, "slaget ved Hastings", "the Battle of Hastings"],
  [1349, "svartedauden kommer til Norge", "the Black Death reaches Norway"],
  [1492, "Columbus når Amerika", "Columbus reaches America"],
  [1543, "Kopernikus setter sola i midten", "Copernicus puts the Sun in the middle"],
  [1609, "Galilei retter kikkerten mot himmelen", "Galileo turns his telescope to the sky"],
  [1687, "Newton gir ut tyngdeloven", "Newton publishes the law of gravity"],
  [1776, "USA erklærer seg uavhengig", "the United States declares independence"],
  [1789, "den franske revolusjonen", "the French Revolution"],
  [1814, "Norge får grunnloven", "Norway gets its constitution"],
  [1859, "Darwin gir ut «Artenes opprinnelse»", "Darwin publishes On the Origin of Species"],
  [1876, "telefonen blir oppfunnet", "the telephone is invented"],
  [1903, "brødrene Wright flyr", "the Wright brothers fly"],
  [1905, "Norge blir selvstendig", "Norway becomes independent"],
  [1911, "Amundsen når Sydpolen", "Amundsen reaches the South Pole"],
  [1914, "første verdenskrig bryter ut", "the First World War breaks out"],
  [
    1936,
    "de første kraftige TV-sendingene, fra OL i Berlin",
    "the first strong television broadcasts, from the Berlin Olympics",
  ],
  [1939, "andre verdenskrig bryter ut", "the Second World War breaks out"],
  [1945, "andre verdenskrig slutter", "the Second World War ends"],
  [1957, "Sputnik 1 går i bane", "Sputnik 1 goes into orbit"],
  [1961, "Gagarin blir det første mennesket i rommet", "Gagarin becomes the first person in space"],
  [1969, "de første menneskene går på månen", "the first people walk on the Moon"],
  [1977, "Voyager-sondene skytes opp", "the Voyager probes are launched"],
  [1989, "Berlinmuren faller", "the Berlin Wall falls"],
  [1991, "verdensveven blir åpnet for alle", "the World Wide Web opens to everyone"],
  [1994, "OL på Lillehammer", "the Lillehammer Olympics"],
  [2007, "den første iPhonen", "the first iPhone"],
  [2012, "Higgs-partikkelen blir funnet", "the Higgs particle is found"],
  [
    2015,
    "gravitasjonsbølger blir målt for første gang",
    "gravitational waves are measured for the first time",
  ],
  [2021, "James Webb-teleskopet skytes opp", "the James Webb telescope is launched"],
];

/** The year of the Earth seen now from `ly` light years away. */
export const seenYear = (ly: number, now: number): number => now - ly;

/** The latest event that light from the Earth has had time to bring that far, or null. */
export function lastSeen(year: number): { year: number; text: string } | null {
  let last: readonly [number, string, string] | null = null;
  for (const e of EVENTS) if (e[0] <= year) last = e;
  return last ? { year: last[0], text: tr(last[1], last[2]) } : null;
}

const yearText = (y: number) =>
  y < 0 ? tr(`${Math.round(-y)} f.Kr.`, `${Math.round(-y)} BC`) : String(Math.floor(y));

/** The words for a star `ly` light years away. */
export function seenWords(ly: number, now: number): string {
  const y = seenYear(ly, now);
  const last = lastSeen(y);
  const radio = y >= 1936;
  return `<p>${tr(
    `Lyset fra jorda bruker ${ly < 10 ? ly.toFixed(1).replace(".", ",") : Math.round(ly)} år hit. Ser noen herfra mot oss i dag, ser de jorda slik den var i <b>${yearText(y)}</b>.`,
    `Light from the Earth takes ${ly < 10 ? ly.toFixed(1) : Math.round(ly)} years to get here. Anyone here looking at us today would see the Earth as it was in <b>${yearText(y)}</b>.`,
  )}${
    last
      ? tr(
          ` Det siste de kan ha fått med seg: ${last.text} (${yearText(last.year)}).`,
          ` The latest they could have seen: ${last.text} (${yearText(last.year)}).`,
        )
      : ""
  }</p>
    <p class="muted">${
      radio
        ? tr(
            "Lekkasjen fra radio, TV og radar har nådd hit, men er altfor svak til å høres med mottakere som våre.",
            "The leak from radio, television and radar has reached here, but is far too faint to hear with receivers like ours.",
          )
        : tr(
            "Ingen radio eller TV fra jorda har kommet så langt ennå.",
            "No radio or television from the Earth has got this far yet.",
          )
    }</p>`;
}

/** The section for one star or system. */
export const seenHtml = (ly: number, now: number): string =>
  `<div class="kicker spaced">${tr("Hva ser de av jorda nå?", "What do they see of the Earth now?")}</div>${seenWords(ly, now)}`;
