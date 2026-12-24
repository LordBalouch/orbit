/* ORBIT level 4: «Melkeveien som 100 stjerner». Main-sequence stars near the Sun by class, as
   shares of the number (LeDrew 2001, the usual table): M 76.45 %, K 12.1 %, G 7.6 %, F 3 %, A 0.6 %,
   B 0.13 %, O 0.00003 %. Shown as 100 squares, rounded so they add up (largest remainder). The
   other button weights each class by a typical luminosity (M 0.04, K 0.4, G 1, F 3, A 20, B 1,000,
   O 100,000 suns), and the picture flips: the few B stars give most of the light. Giants and
   white dwarfs are left out, so this is a sketch, not a census. */

import { LOCALE, tr } from "../shared/language.ts";

interface Kind {
  cls: string;
  share: number;
  light: number;
  colour: string;
  temp: string;
  life: [string, string];
}

const KINDS: Kind[] = [
  {
    cls: "O",
    share: 3e-7,
    light: 1e5,
    colour: "#93c5fd",
    temp: "30 000–50 000",
    life: ["noen få millioner år", "a few million years"],
  },
  {
    cls: "B",
    share: 0.0013,
    light: 1000,
    colour: "#bfdbfe",
    temp: "10 000–30 000",
    life: ["titalls til hundrevis av millioner år", "tens to hundreds of millions of years"],
  },
  {
    cls: "A",
    share: 0.006,
    light: 20,
    colour: "#f1f5f9",
    temp: "7 500–10 000",
    life: ["rundt en milliard år", "about a billion years"],
  },
  {
    cls: "F",
    share: 0.03,
    light: 3,
    colour: "#fef9c3",
    temp: "6 000–7 500",
    life: ["noen milliarder år", "a few billion years"],
  },
  {
    cls: "G",
    share: 0.076,
    light: 1,
    colour: "#fde047",
    temp: "5 200–6 000",
    life: ["rundt 10 milliarder år", "about 10 billion years"],
  },
  {
    cls: "K",
    share: 0.121,
    light: 0.4,
    colour: "#fb923c",
    temp: "3 700–5 200",
    life: ["15–50 milliarder år", "15–50 billion years"],
  },
  {
    cls: "M",
    share: 0.7645,
    light: 0.04,
    colour: "#ef4444",
    temp: "2 400–3 700",
    life: ["hundrevis av milliarder år og mer", "hundreds of billions of years and more"],
  },
];

/** Round shares to whole squares that add up to `n`, largest remainder first. */
export function squares(shares: number[], n = 100): number[] {
  const total = shares.reduce((a, b) => a + b, 0);
  const raw = shares.map((s) => (s / total) * n);
  const out = raw.map(Math.floor);
  let left = n - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

/** Squares per class, by number of stars or by light. */
export const countsBy = (light: boolean): number[] =>
  squares(KINDS.map((k) => (light ? k.share * k.light : k.share)));

function gridSvg(light: boolean, picked: number): string {
  const counts = countsBy(light);
  const cells: string[] = [];
  let i = 0;
  counts.forEach((n, k) => {
    for (let j = 0; j < n; j++, i++) {
      const x = 8 + (i % 10) * 18;
      const y = 4 + Math.floor(i / 10) * 18;
      cells.push(
        `<rect x="${x}" y="${y}" width="15" height="15" rx="3" fill="${KINDS[k].colour}" class="hs-cell${k === picked ? " on" : ""}" data-act="hundred-kind" data-k="${k}"/>`,
      );
    }
  });
  return `<svg class="hs-grid" viewBox="0 0 190 186" role="img" aria-label="${tr("Melkeveien som 100 stjerner", "The Milky Way as 100 stars")}">${cells.join("")}</svg>`;
}

/** The part that changes. */
export function hundredOut(light: boolean, picked: number): string {
  const k = KINDS[picked];
  const counts = countsBy(light);
  const pct = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
  const buttons = KINDS.map(
    (q, i) =>
      `<button type="button" class="btn" data-act="hundred-kind" data-k="${i}" aria-pressed="${i === picked}"><span class="snd-dot" style="background:${q.colour}"></span>${q.cls}</button>`,
  ).join("");
  return `${gridSvg(light, picked)}<div class="row life-presets">${buttons}</div><table class="travel">
    <tr><td>${tr("Klasse", "Class")}</td><td>${k.cls}${k.cls === "G" ? tr(", som sola", ", like the Sun") : ""}</td></tr>
    <tr><td>${tr("Overflate", "Surface")}</td><td>${k.temp} K</td></tr>
    <tr><td>${tr("Av alle stjernene", "Of all the stars")}</td><td>${pct.format(k.share * 100)} %</td></tr>
    <tr><td>${light ? tr("Ruter etter lys", "Squares by light") : tr("Ruter etter antall", "Squares by number")}</td><td>${counts[picked]} ${tr("av 100", "of 100")}</td></tr>
    <tr><td>${tr("Lever", "Lives")}</td><td>${tr(...k.life)}</td></tr></table>`;
}

/** The box. */
export function hundredHtml(light: boolean, picked: number): string {
  return `<div class="kicker spaced">${tr("Melkeveien som 100 stjerner", "The Milky Way as 100 stars")}</div>
    <p class="muted">${tr(
      "Hvis Melkeveien bare hadde 100 stjerner, ville 76 av dem vært små, røde dverger som du ikke ser én eneste av med øyet. Sola er større enn rundt ni av ti. Men se hvem som lyser.",
      "If the Milky Way had only 100 stars, 76 of them would be small red dwarfs, not one of which you can see by eye. The Sun is bigger than about nine in ten. But look at who does the shining.",
    )}</p>
    <div class="row life-presets"><button type="button" class="btn" data-act="hundred-by" data-light="0" aria-pressed="${!light}">${tr("Etter antall", "By number")}</button><button type="button" class="btn" data-act="hundred-by" data-light="1" aria-pressed="${light}">${tr("Etter lys", "By light")}</button></div>
    <div data-hundred-out>${hundredOut(light, picked)}</div>
    <p class="note">${tr(
      "Bare stjerner på hovedserien nær sola (LeDrew 2001), uten kjemper og hvite dverger. O-stjernene er så sjeldne at det går én på rundt tre millioner, men hver av de få som finnes, lyser som hundre tusen soler. Ingen røde dverger har ennå rukket å dø: universet er for ungt.",
      "Only main-sequence stars near the Sun (LeDrew 2001), without giants and white dwarfs. O stars are so rare there is about one in three million, but each of the few there are shines like a hundred thousand suns. No red dwarf has died yet: the universe is too young.",
    )}</p>`;
}
