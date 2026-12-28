/* ORBIT level 4: «Lokalgruppen på én flytur». A guided flight through our own group of
   galaxies: from the Milky Way out to its companions, over to Andromeda and Triangulum, past the
   loners at the edge, and out to see the whole group. Each stop is a galaxy in the data, found
   by its catalogue name, with how close to fly (Mpc). */

import { tr } from "../shared/language.ts";

type Two = [string, string];

export const STOPS: { catalogue: string | null; distance: number; title: Two; text: Two }[] = [
  {
    catalogue: "Milky Way",
    distance: 0.06,
    title: ["Melkeveien", "The Milky Way"],
    text: [
      "Hjemme. 100 000 lysår på tvers, et par hundre milliarder stjerner, og sola et sted ute i en arm.",
      "Home. 100,000 light years across, a couple of hundred billion stars, and the Sun somewhere out in an arm.",
    ],
  },
  {
    catalogue: "Sag dSph",
    distance: 0.03,
    title: ["Skytten-dvergen", "The Sagittarius Dwarf"],
    text: [
      "Den nærmeste galaksen, på den andre siden av sentrum. Den har passert gjennom skiva flere ganger og blir revet i stykker.",
      "The nearest galaxy, on the far side of the centre. It has passed through the disk several times and is being torn apart.",
    ],
  },
  {
    catalogue: "LMC",
    distance: 0.03,
    title: ["Den store magellanske sky", "The Large Magellanic Cloud"],
    text: [
      "160 000 lysår unna, synlig med blotte øyet fra sør. Den er så tung at den drar Melkeveien litt ut av stilling.",
      "160,000 light years away, visible to the naked eye from the south. It is so heavy that it pulls the Milky Way a little out of place.",
    ],
  },
  {
    catalogue: "SMC",
    distance: 0.03,
    title: ["Den lille magellanske sky", "The Small Magellanic Cloud"],
    text: [
      "Følger med den store. De to deler en bro av gass, og en lang hale av gass ligger etter dem: Magellanstrømmen.",
      "Follows the large one. The two share a bridge of gas, and a long tail of gas lies behind them: the Magellanic Stream.",
    ],
  },
  {
    catalogue: "NGC6822",
    distance: 0.02,
    title: ["Barnards galakse", "Barnard's Galaxy"],
    text: [
      "En liten, uregelmessig galakse som lager stjerner i lyse gasskyer. Den har klart seg alene i milliarder av år.",
      "A small irregular galaxy that makes stars in bright gas clouds. It has managed on its own for billions of years.",
    ],
  },
  {
    catalogue: "MESSIER031",
    distance: 0.12,
    title: ["Andromeda", "Andromeda"],
    text: [
      "Den største i gruppen, 2,5 millioner lysår unna, og på vei mot oss med 110 km/s. Om omtrent 4,5 milliarder år møtes vi.",
      "The biggest in the group, 2.5 million light years away, and coming towards us at 110 km/s. In about 4.5 billion years we meet.",
    ],
  },
  {
    catalogue: "MESSIER033",
    distance: 0.06,
    title: ["Triangelgalaksen", "Triangulum"],
    text: [
      "Den tredje spiralen i gruppen, trolig en følgesvenn av Andromeda. Det fjerneste mange kan se med blotte øyet.",
      "The third spiral in the group, probably a companion of Andromeda. The furthest thing many can see with the naked eye.",
    ],
  },
  {
    catalogue: "IC1613",
    distance: 0.02,
    title: ["IC 1613", "IC 1613"],
    text: [
      "En rolig dverg langt fra de store. Uten støv, så astronomene bruker den til å teste avstandsmålene sine.",
      "A calm dwarf far from the big ones. Free of dust, so astronomers use it to test their distance yardsticks.",
    ],
  },
  {
    catalogue: "WLM",
    distance: 0.02,
    title: ["WLM", "WLM"],
    text: [
      "Helt ute i kanten, over 3 millioner lysår unna. Navnet er etter Wolf, Lundmark og Melotte, som fant og beskrev den.",
      "Right out at the edge, over 3 million light years away. The name is after Wolf, Lundmark and Melotte, who found and described it.",
    ],
  },
  {
    catalogue: null,
    distance: 2.4,
    title: ["Hele Lokalgruppen", "The whole Local Group"],
    text: [
      "Rundt 10 millioner lysår på tvers og rundt 100 galakser, de fleste små dverger rundt de to store. Mellom gruppene er det nesten tomt.",
      "Around 10 million light years across and around 100 galaxies, most of them small dwarfs round the two big ones. Between the groups it is almost empty.",
    ],
  },
];

/** The part that changes with each stop (k = -1 before the start). */
export function localOut(k: number): string {
  if (k < 0)
    return `<p class="note">${tr("Trykk spill for å fly, eller gå ett stopp av gangen.", "Press play to fly, or go one stop at a time.")}</p>`;
  const s = STOPS[k];
  return `<p class="note"><strong>${k + 1}/${STOPS.length} · ${tr(s.title[0], s.title[1])}.</strong> ${tr(s.text[0], s.text[1])}</p>`;
}

/** The box. */
export function localHtml(k: number, playing: boolean): string {
  return `<div class="kicker spaced">${tr("Lokalgruppen på én flytur", "The Local Group in one flight")}</div>
    <p class="muted">${tr(
      "Fra Melkeveien ut til følgesvennene, over til Andromeda og Triangelgalaksen, forbi enslingene i kanten og ut for å se hele gruppen.",
      "From the Milky Way out to the companions, over to Andromeda and Triangulum, past the loners at the edge and out to see the whole group.",
    )}</p>
    <div class="row life-presets">
      <button type="button" class="btn" data-act="local-play" aria-label="${playing ? tr("Pause", "Pause") : tr("Spill av", "Play")}">${playing ? "❚❚" : "▶"}</button>
      <button type="button" class="btn ghost" data-act="local-step" data-step="-1">${tr("Forrige", "Previous")}</button>
      <button type="button" class="btn ghost" data-act="local-step" data-step="1">${tr("Neste", "Next")}</button>
    </div>
    <div data-local-out>${localOut(k)}</div>`;
}
