/* ORBIT, level 2: the sounds of the worlds. Real recordings at NASA: the wind on Mars through
   Perseverance's microphones, and radio and plasma waves round the planets turned into sound,
   as a radio turns radio waves into sound. Links, checked 22.12.2026; the sounds stay at NASA. */

import { tr } from "../shared/language.ts";

type Sound = readonly [string, string, string];

const SOUNDS: Record<string, readonly Sound[]> = {
  Mars: [
    [
      "Vind, støvvirvler og laserknepp tatt opp av Perseverances mikrofoner",
      "Wind, dust devils and laser zaps recorded by Perseverance's microphones",
      "https://science.nasa.gov/mission/mars-2020-perseverance/sounds-of-mars/",
    ],
  ],
  Jupiter: [
    [
      "Radiobølger fra Ganymedes, fanget av Juno i 2021",
      "Radio waves from Ganymede, caught by Juno in 2021",
      "https://www.jpl.nasa.gov/images/pia25030-audio-of-junos-ganymede-flyby/",
    ],
  ],
  Ganymede: [
    [
      "Radiobølger fra Ganymedes, fanget av Juno i 2021",
      "Radio waves from Ganymede, caught by Juno in 2021",
      "https://www.jpl.nasa.gov/images/pia25030-audio-of-junos-ganymede-flyby/",
    ],
  ],
  Saturn: [
    [
      "Plasmabølger mellom Saturn og Enceladus, tatt opp av Cassini i 2017",
      "Plasma waves between Saturn and Enceladus, recorded by Cassini in 2017",
      "https://science.nasa.gov/resource/sound-of-saturn-radio-emissions-of-the-planet-and-enceladus/",
    ],
  ],
  Enceladus: [
    [
      "Plasmabølger mellom Saturn og Enceladus, tatt opp av Cassini i 2017",
      "Plasma waves between Saturn and Enceladus, recorded by Cassini in 2017",
      "https://science.nasa.gov/resource/sound-of-saturn-radio-emissions-of-the-planet-and-enceladus/",
    ],
  ],
  "-31": [
    [
      "Plasma mellom stjernene, hørt av Voyager 1, og andre historiske opptak",
      "Plasma between the stars, heard by Voyager 1, and other historical recordings",
      "https://www.nasa.gov/historical-sounds/",
    ],
  ],
  "-32": [
    [
      "NASAs historiske lyder, blant dem Voyagers plasmabølger",
      "NASA's historical sounds, among them the Voyagers' plasma waves",
      "https://www.nasa.gov/historical-sounds/",
    ],
  ],
};

/** The section «Lyden der» for a world (English name) or a spacecraft (NAIF id), or "". */
export function soundsHtml(key: string): string {
  const list = SOUNDS[key];
  if (!list) return "";
  return `<div class="kicker" style="margin-top:14px">${tr("Lyden der", "The sound of it")}</div>
    <ul class="list">${list
      .map(
        ([no, en, url]) =>
          `<li><a href="${url}" target="_blank" rel="noopener"><span>${tr(no, en)}</span><small>${tr("hos NASA", "at NASA")} ↗</small></a></li>`,
      )
      .join("")}</ul>
    <p class="note">${tr(
      "Rommet er stille: der det ikke er luft, er det ingen lyd. Mars har tynn luft, så der høres vinden. Resten er radiobølger og svingninger i gassen rundt planetene, flyttet ned til tonene vi hører, slik en radio gjør.",
      "Space is silent: without air there is no sound. Mars has thin air, so the wind can be heard there. The rest are radio waves and ripples in the gas round the planets, moved down to the pitches we hear, as a radio does.",
    )} ${tr("Mer:", "More:")} <a href="https://www.nasa.gov/sounds-from-beyond/" target="_blank" rel="noopener">${tr("Lyder fra rommet hos NASA", "Sounds from Beyond at NASA")}</a>.</p>`;
}
