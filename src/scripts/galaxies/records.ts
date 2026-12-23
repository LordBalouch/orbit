/* ORBIT level 4: «Rekordene». The galaxies that hold the records, each set against the Milky
   Way on a bar. Porphyrion: radio jets 7 Mpc long (Oei et al. 2024). MoM-z14: redshift 14.44,
   280 million years after the Big Bang (Naidu et al. 2025). The Sagittarius Dwarf: 70,000 light
   years away (the Canis Major Dwarf, nearer, may not be a galaxy). Segue 1: about 300 suns of
   light and some 3,400 times as much dark matter as stars (Simon et al. 2011). Super spirals:
   up to 570 km/s (Ogle et al. 2019). Seen with the naked eye: Andromeda, and under a perfect sky
   Bode's Galaxy, 12 million light years. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
type Two = [string, string];

interface Record {
  title: Two;
  name: Two;
  value: Two;
  /** The record over the same thing for the Milky Way. */
  times: number;
  vs: Two;
  about: Two;
}

export const RECORDS: Record[] = [
  {
    title: ["Størst", "Biggest"],
    name: ["Porphyrion", "Porphyrion"],
    value: ["23 millioner lysår", "23 million light years"],
    times: 23_000_000 / 100_000,
    vs: ["Melkeveiens skive, 100 000 lysår", "the Milky Way's disk, 100,000 light years"],
    about: [
      "Ikke stjernene, men to stråler av gass fra et svart hull, sett i radio. Funnet i 2024 med LOFAR. De er lange som 230 Melkeveier på rad.",
      "Not the stars, but two jets of gas from a black hole, seen in radio. Found in 2024 with LOFAR. They are as long as 230 Milky Ways in a row.",
    ],
  },
  {
    title: ["Fjernest", "Furthest"],
    name: ["MoM-z14", "MoM-z14"],
    value: ["280 millioner år etter Big Bang", "280 million years after the Big Bang"],
    times: 13_500 / 0.026,
    vs: [
      "lyset fra Melkeveiens sentrum, 26 000 år",
      "the light from the Milky Way's centre, 26,000 years",
    ],
    about: [
      "Funnet med James Webb i 2025, rødforskyvning 14,44. Lyset har reist i 13,5 milliarder år, og galaksen er nå 33 milliarder lysår unna fordi universet har utvidet seg underveis.",
      "Found with James Webb in 2025, redshift 14.44. The light has travelled for 13.5 billion years, and the galaxy is now 33 billion light years away because the universe expanded on the way.",
    ],
  },
  {
    title: ["Nærmest", "Nearest"],
    name: ["Skytten-dvergen", "The Sagittarius Dwarf"],
    value: ["70 000 lysår fra oss", "70,000 light years from us"],
    times: 70_000 / 26_000,
    vs: ["Melkeveiens sentrum, 26 000 lysår", "the Milky Way's centre, 26,000 light years"],
    about: [
      "Den ligger på den andre siden av sentrum og blir revet i stykker av Melkeveien. Stjernene den mister, ligger som et bånd rundt hele himmelen.",
      "It lies on the far side of the centre and is being torn apart by the Milky Way. The stars it loses lie as a band all round the sky.",
    ],
  },
  {
    title: ["Mørkest", "Darkest"],
    name: ["Segue 1", "Segue 1"],
    value: ["3 400 × mer mørk materie enn stjerner", "3,400 × more dark matter than stars"],
    times: 3400 / 20,
    vs: ["Melkeveien, rundt 20 ×", "the Milky Way, around 20 ×"],
    about: [
      "En av de svakeste galaksene vi kjenner: noen få stjerner som til sammen lyser som 300 soler. Uten mørk materie ville de ha fløyet fra hverandre for lenge siden.",
      "One of the faintest galaxies we know: a few stars that together shine like 300 suns. Without dark matter they would have flown apart long ago.",
    ],
  },
  {
    title: ["Raskest", "Fastest"],
    name: ["Superspiralene", "The super spirals"],
    value: ["570 km/s rundt", "570 km/s round"],
    times: 570 / 229,
    vs: ["Melkeveien, 229 km/s", "the Milky Way, 229 km/s"],
    about: [
      "De største spiralgalaksene vi kjenner, opptil 20 ganger så lyssterke som Melkeveien. Etter Tully–Fisher veier de mange ganger mer.",
      "The biggest spiral galaxies we know, up to 20 times as bright as the Milky Way. By Tully–Fisher they weigh many times more.",
    ],
  },
  {
    title: ["Med blotte øyet", "With the naked eye"],
    name: ["Bodes galakse", "Bode's Galaxy"],
    value: ["12 millioner lysår", "12 million light years"],
    times: 12_000_000 / 2_500_000,
    vs: ["Andromeda, 2,5 millioner lysår", "Andromeda, 2.5 million light years"],
    about: [
      "Andromeda ser alle under mørk himmel. Bodes galakse har noen få med svært skarpe øyne sett, under en perfekt himmel. Lyset dro for 12 millioner år siden, før våre forfedre skilte lag med sjimpansene.",
      "Everyone sees Andromeda under a dark sky. A few people with very sharp eyes have seen Bode's Galaxy, under a perfect sky. The light set out 12 million years ago, before our ancestors parted from the chimpanzees.",
    ],
  },
];

/** The bar: the record on a log scale, the Milky Way's mark at 1. */
function bar(times: number): string {
  const W = 300;
  const top = 6; // the same scale for all, up to a million times
  const x = (v: number) => 6 + (Math.log10(v) / top) * (W - 12);
  return `<svg class="tf-line" viewBox="0 0 ${W} 34" role="img" aria-label="${fmt.format(times)} ×">
    <rect x="6" y="10" width="${(x(times) - 6).toFixed(1)}" height="10" rx="3" class="rec-bar"/>
    <line x1="${x(1)}" x2="${x(1)}" y1="6" y2="24" class="rec-one"/>
    <text x="${x(1) + 3}" y="32" class="rc-tick">1</text>
    ${[10, 1000, 100_000].map((v) => `<line x1="${x(v)}" x2="${x(v)}" y1="22" y2="25" class="rec-tick"/>`).join("")}
    <text x="${Math.min(x(times) + 4, W - 60)}" y="19" class="rc-tick">${fmt.format(times)} ×</text></svg>`;
}

/** The part that changes with the buttons. */
export function recordOut(k: number): string {
  const r = RECORDS[k];
  return `<table class="travel">
    <tr><td>${tr(r.name[0], r.name[1])}</td><td>${tr(r.value[0], r.value[1])}</td></tr>
    <tr><td>${tr("Mot", "Against")}</td><td>${tr(r.vs[0], r.vs[1])}</td></tr></table>
    ${bar(r.times)}
    <p class="note">${tr(r.about[0], r.about[1])}</p>`;
}

/** The box. */
export function recordsHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Rekordene", "The records")}</div>
    <p class="muted">${tr(
      "Galaksene som har rekordene, hver målt mot Melkeveien. Streken er logaritmisk: hvert steg er ti ganger mer.",
      "The galaxies that hold the records, each measured against the Milky Way. The bar is logarithmic: every step is ten times more.",
    )}</p>
    <div class="row life-presets">${RECORDS.map((r, j) => `<button type="button" class="btn ghost" data-act="record" data-k="${j}" aria-pressed="${j === k}">${tr(r.title[0], r.title[1])}</button>`).join("")}</div>
    <div data-record-out>${recordOut(k)}</div>`;
}
