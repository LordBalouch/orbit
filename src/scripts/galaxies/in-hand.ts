/* ORBIT level 4: «Melkeveien i hånda». Shrink the Milky Way, 100,000 light-years across, to a
   dinner plate, a football pitch or the length of Norway, and see where everything else lands:
   the Sun, the nearest star, the whole Solar System, the Magellanic Cloud, Andromeda, the Virgo
   cluster and the edge of what we can see. Each length is set beside something of about that size. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
type Two = [string, string];

const MILKY_WAY_LY = 100_000;

interface Model {
  name: Two;
  metres: number;
}

const MODELS: Model[] = [
  { name: ["en tallerken", "a dinner plate"], metres: 0.26 },
  { name: ["en fotballbane", "a football pitch"], metres: 105 },
  { name: ["Norge på langs", "Norway end to end"], metres: 1_750_000 },
];

/** Things out in space, with their size or distance in light-years. */
const SPACE: [ly: number, what: Two][] = [
  [0.00095, ["Hele solsystemet, ut til Neptun", "The whole Solar System, out to Neptune"]],
  [4.24, ["Avstanden til nærmeste stjerne", "The distance to the nearest star"]],
  [26_700, ["Sola fra sentrum", "The Sun from the centre"]],
  [160_000, ["Den store magellanske sky", "The Large Magellanic Cloud"]],
  [2_500_000, ["Andromedagalaksen", "The Andromeda galaxy"]],
  [54_000_000, ["Virgohopen", "The Virgo cluster"]],
  [46_500_000_000, ["Kanten av det synlige universet", "The edge of the visible universe"]],
];

/** Everyday things to hold the lengths up against, in metres. */
const THINGS: [m: number, what: Two][] = [
  [1e-10, ["et atom", "an atom"]],
  [1e-7, ["et virus", "a virus"]],
  [8e-6, ["et rødt blodlegeme", "a red blood cell"]],
  [7e-5, ["et hårstrå", "a hair"]],
  [1e-3, ["et sandkorn", "a grain of sand"]],
  [0.02, ["en mynt", "a coin"]],
  [0.3, ["en linjal", "a ruler"]],
  [2, ["en dør", "a door"]],
  [30, ["et svømmebasseng", "a swimming pool"]],
  [330, ["Eiffeltårnet", "the Eiffel Tower"]],
  [3000, ["en tur på en halvtime", "a half-hour walk"]],
  [40_000, ["et maraton", "a marathon"]],
  [400_000, ["Oslo–Bergen i luftlinje", "Oslo to Bergen as the crow flies"]],
  [6_400_000, ["jordas radius", "the Earth's radius"]],
  [384_000_000, ["avstanden til Månen", "the distance to the Moon"]],
  [1.5e11, ["avstanden til Sola", "the distance to the Sun"]],
];

/** A length in metres, in the unit that suits it. */
export function lengthText(m: number): string {
  const units: [number, string][] = [
    [1e3, "km"],
    [1, "m"],
    [1e-2, "cm"],
    [1e-3, "mm"],
    [1e-6, "µm"],
    [1e-9, "nm"],
  ];
  for (const [size, unit] of units) if (m >= size) return `${fmt.format(m / size)} ${unit}`;
  return `${fmt.format(m / 1e-12)} pm`;
}

/** The everyday thing nearest in size, on a log scale, and how the length compares with it. */
export function likeThing(m: number): string {
  let best = THINGS[0];
  for (const t of THINGS)
    if (Math.abs(Math.log(t[0] / m)) < Math.abs(Math.log(best[0] / m))) best = t;
  const thing = tr(best[1][0], best[1][1]);
  const ratio = m / best[0];
  if (ratio > 0.67 && ratio < 1.5) return tr(`omtrent som ${thing}`, `about ${thing}`);
  return ratio > 1
    ? tr(`${fmt.format(ratio)} ganger ${thing}`, `${fmt.format(ratio)} times ${thing}`)
    : tr(
        `${fmt.format(1 / ratio)} ganger mindre enn ${thing}`,
        `${fmt.format(1 / ratio)} times smaller than ${thing}`,
      );
}

/** The part that changes with the buttons. */
export function handOut(k: number): string {
  const model = MODELS[k];
  const scale = model.metres / MILKY_WAY_LY;
  const rows = SPACE.map(([ly, what]) => {
    const m = ly * scale;
    return `<tr><td>${tr(what[0], what[1])}</td><td>${lengthText(m)}<br><span class="muted">${likeThing(m)}</span></td></tr>`;
  }).join("");
  return `<table class="travel hand-table">${rows}</table>`;
}

/** The box. */
export function handHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Melkeveien i hånda", "The Milky Way in your hand")}</div>
    <p class="muted">${tr(
      "Krymp Melkeveien, 100 000 lysår på tvers, og se hvor resten havner.",
      "Shrink the Milky Way, 100,000 light-years across, and see where the rest ends up.",
    )}</p>
    <div class="row life-presets">${MODELS.map((m, j) => `<button type="button" class="btn ghost" data-act="in-hand" data-k="${j}" aria-pressed="${j === k}">${tr(m.name[0], m.name[1])}</button>`).join("")}</div>
    <div data-hand-out>${handOut(k)}</div>
    <p class="note">${tr(
      "Selv om Melkeveien er en tallerken, er hele solsystemet mindre enn et virus. Galaksene ligger tett i forhold til størrelsen sin, men stjernene inni dem ligger ekstremt spredt.",
      "Even with the Milky Way as a plate, the whole Solar System is smaller than a virus. Galaxies lie close together for their size, but the stars inside them are extremely spread out.",
    )}</p>`;
}
