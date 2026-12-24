/* ORBIT level 4: «Metusalem-stjerna». HD 140283, 200 light-years away in Libra, is a halo star with
   about 1/250 of the Sun's iron ([Fe/H] ≈ −2.4), passing through the disc at some 370 km/s and
   just too faint for the eye (V 7.2). Bond et al. (2013) used a Hubble parallax and put its age at
   14.46 ± 0.8 billion years, which made headlines for being older than the universe (13.79,
   Planck 2018), though inside the error bars. Tang and Joyce (2021) got 12.0 ± 0.5 with MESA
   models and a measured size from interferometry; Guillaume et al. (2024) got 12.3 with the
   star's own mix of elements, but 14 if the mix is simply scaled from the Sun's. The age hangs on
   what the models assume. */

import { LOCALE, tr } from "../shared/language.ts";

const UNIVERSE = 13.79;

const STUDIES: {
  who: [string, string];
  year: number;
  age: number;
  err: number;
  no: string;
  en: string;
}[] = [
  {
    who: ["Bond m.fl.", "Bond et al."],
    year: 2013,
    age: 14.46,
    err: 0.8,
    no: "Avstand fra Hubble, modeller med solas blanding",
    en: "Distance from Hubble, models with the Sun's mix",
  },
  {
    who: ["Tang og Joyce", "Tang and Joyce"],
    year: 2021,
    age: 12.0,
    err: 0.5,
    no: "Størrelsen målt med interferometri, MESA-modeller",
    en: "Size measured by interferometry, MESA models",
  },
  {
    who: ["Guillaume m.fl.", "Guillaume et al."],
    year: 2024,
    age: 14.0,
    err: 0,
    no: "Blanding skalert fra sola",
    en: "Mix scaled from the Sun's",
  },
  {
    who: ["Guillaume m.fl.", "Guillaume et al."],
    year: 2024,
    age: 12.3,
    err: 0,
    no: "Stjernas egen blanding av grunnstoffer",
    en: "The star's own mix of elements",
  },
];

/** Whether a study puts the star older than the universe, the error bar included. */
export const tooOld = (k: number): boolean => STUDIES[k].age - STUDIES[k].err > UNIVERSE;

/** Whether the age, without error bar, is over the universe's. */
export const overAge = (k: number): boolean => STUDIES[k].age > UNIVERSE;

const x = (gyr: number): number => 20 + ((gyr - 11) / 5) * 260;

function chartSvg(k: number): string {
  const rows = STUDIES.map((s, i) => {
    const y = 26 + i * 26;
    const on = i === k;
    const bar =
      s.err > 0
        ? `<line x1="${x(s.age - s.err).toFixed(1)}" x2="${x(s.age + s.err).toFixed(1)}" y1="${y}" y2="${y}" class="mt-err"/>`
        : "";
    return `<g data-act="methuselah" data-k="${i}" class="mt-row${on ? " on" : ""}"><rect x="0" y="${y - 12}" width="300" height="24" class="mt-hit"/>${bar}<circle cx="${x(s.age).toFixed(1)}" cy="${y}" r="${on ? 5 : 4}" class="mt-dot${s.age > UNIVERSE ? " old" : ""}"/><text x="${(x(s.age) + 8).toFixed(1)}" y="${y - 6}" class="rc-tick">${tr(...s.who)} ${s.year}</text></g>`;
  }).join("");
  const ticks = [11, 12, 13, 14, 15, 16]
    .map(
      (g) =>
        `<line x1="${x(g)}" x2="${x(g)}" y1="128" y2="132" class="gc-mark"/><text x="${x(g)}" y="143" text-anchor="middle" class="rc-tick">${g}</text>`,
    )
    .join("");
  return `<svg class="mt-chart" viewBox="0 0 300 156" role="img" aria-label="${tr("Alderen til Metusalem-stjerna i ulike studier", "The Methuselah star's age in different studies")}">
    <rect x="${x(UNIVERSE)}" y="8" width="${(x(16) - x(UNIVERSE)).toFixed(1)}" height="120" class="mt-too"/>
    <line x1="${x(UNIVERSE)}" x2="${x(UNIVERSE)}" y1="8" y2="128" class="mt-universe"/>
    <text x="${x(UNIVERSE) + 4}" y="124" class="rc-tick">${tr("eldre enn universet", "older than the universe")}</text>
    ${rows}<line x1="20" x2="280" y1="128" y2="128" class="gc-mark"/>${ticks}
    <text x="150" y="154" text-anchor="middle" class="rc-tick">${tr("milliarder år", "billion years")}</text></svg>`;
}

/** The part that changes with the study. */
export function methuselahOut(k: number): string {
  const s = STUDIES[k];
  const one = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
  const verdict = tooOld(k)
    ? tr(
        "Eldre enn universet, selv med feilmarginen",
        "Older than the universe, even with the error bar",
      )
    : overAge(k)
      ? tr(
          "Eldre enn universet, men innenfor feilmarginen",
          "Older than the universe, but inside the error bar",
        )
      : tr("Yngre enn universet", "Younger than the universe");
  return `${chartSvg(k)}<table class="travel">
    <tr><td>${tr("Studie", "Study")}</td><td>${tr(...s.who)} ${s.year}</td></tr>
    <tr><td>${tr("Hvordan", "How")}</td><td>${tr(s.no, s.en)}</td></tr>
    <tr><td>${tr("Alder", "Age")}</td><td>${one.format(s.age)}${s.err > 0 ? ` ± ${one.format(s.err)}` : ""} ${tr("milliarder år", "billion years")}</td></tr>
    <tr><td>${tr("Mot universet", "Against the universe")}</td><td>${verdict}</td></tr></table>`;
}

/** The box. */
export function methuselahHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Metusalem-stjerna", "The Methuselah star")}</div>
    <p class="muted">${tr(
      "HD 140283, 200 lysår unna i Vekten, er en av de eldste stjernene vi kjenner. Den har bare en 250-del av jernet i sola og suser gjennom skiva med rundt 370 km/s. I 2013 så den ut til å være eldre enn universet selv. Trykk på en studie.",
      "HD 140283, 200 light-years away in Libra, is one of the oldest stars we know. It has only a 250th of the Sun's iron and rushes through the disc at about 370 km/s. In 2013 it seemed to be older than the universe itself. Tap a study.",
    )}</p>
    <div data-methuselah-out>${methuselahOut(k)}</div>
    <p class="note">${tr(
      "Universet er 13,79 milliarder år (Planck 2018), så ingen stjerne kan være eldre. Alderen til en stjerne er ikke målt direkte, men regnet ut med modeller av hvordan den brenner, og den avhenger av hva modellene antar om blandingen av grunnstoffer og hvordan varmen strømmer. Med stjernas egen blanding lander nyere studier rundt 12 milliarder år. Med en kikkert kan du se den selv, lysstyrke 7,2.",
      "The universe is 13.79 billion years old (Planck 2018), so no star can be older. A star's age is not measured directly but worked out with models of how it burns, and it hangs on what the models assume about the mix of elements and how heat flows. With the star's own mix, newer studies land at about 12 billion years. With binoculars you can see it yourself, magnitude 7.2.",
    )}</p>`;
}
