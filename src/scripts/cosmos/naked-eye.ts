/* ORBIT level 6: «Det fjerneste du kan se med øyet». How far you see depends on how dark the sky
   is: the faintest star you can see (the limiting magnitude), from about 3 in a city to 7.5 under
   the darkest skies. A galaxy spreads its light, so it needs a darker sky than a star of the same
   magnitude; the thresholds here are rounded from observers' experience. The farthest thing ever
   seen with the naked eye was the gamma-ray burst GRB 080319B (Racusin et al. 2008), at about
   magnitude 5.8 for some 30 seconds, light that had travelled 7.5 billion years; it was caught by
   automatic cameras. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

interface Sight {
  name: string;
  /** The darkest sky it needs: the limiting magnitude. */
  needs: number;
  /** How long its light has travelled, years. */
  years: number;
  /** Seen from Norway? */
  north: boolean;
  note: string;
}

const SIGHTS: readonly Sight[] = [
  {
    name: tr("Den store magellanske sky", "The Large Magellanic Cloud"),
    needs: 3.5,
    years: 1.6e5,
    north: false,
    note: tr("bare fra den sørlige halvkula", "only from the southern hemisphere"),
  },
  {
    name: tr("Andromedagalaksen", "The Andromeda Galaxy"),
    needs: 4.5,
    years: 2.5e6,
    north: true,
    note: tr("en svak, avlang flekk", "a faint, oblong smudge"),
  },
  {
    name: tr("Triangelgalaksen", "The Triangulum Galaxy"),
    needs: 6.3,
    years: 2.7e6,
    north: true,
    note: tr("bare under svært mørk himmel", "only under a very dark sky"),
  },
  {
    name: tr("Bodes galakse (M81)", "Bode's Galaxy (M81)"),
    needs: 7.2,
    years: 1.2e7,
    north: true,
    note: tr(
      "for de skarpeste øynene på de beste stedene",
      "for the sharpest eyes at the best places",
    ),
  },
  {
    name: "GRB 080319B",
    needs: 6,
    years: 7.5e9,
    north: true,
    note: tr(
      "i 30 sekunder 19. mars 2008, hvis du så rett dit",
      "for 30 seconds on 19 March 2008, if you looked right there",
    ),
  },
];

/** The sights you can see under a sky this dark, from Norway or not. */
export const seenUnder = (limit: number, fromNorway: boolean): Sight[] =>
  SIGHTS.filter((s) => s.needs <= limit && (s.north || !fromNorway));

const yearsText = (y: number) =>
  y >= 1e9
    ? `${fmt1.format(y / 1e9)} ${tr("milliarder år", "billion years")}`
    : y >= 1e6
      ? `${fmt1.format(y / 1e6)} ${tr("millioner år", "million years")}`
      : `${fmt.format(y)} ${tr("år", "years")}`;

/** The skies: limiting magnitude and name. */
const SKIES: readonly (readonly [number, string])[] = [
  [3, tr("Byen", "The city")],
  [4.5, tr("Forstaden", "The suburbs")],
  [6, tr("Landet", "The countryside")],
  [6.8, tr("Fjellet", "The mountains")],
  [7.5, tr("Mørkest mulig", "As dark as it gets")],
];

/** The list for a sky. */
export function nakedEyeOut(limit: number): string {
  const rows = SIGHTS.map((s) => {
    const ok = s.needs <= limit;
    return `<tr><td><span class="${ok ? "bn-ok" : "bn-off"}">${ok ? "✓" : "✗"}</span> ${s.name}<br><span class="note">${s.note}</span></td><td><b>${yearsText(s.years)}</b></td></tr>`;
  }).join("");
  const seen = seenUnder(limit, true).filter((s) => s.name !== "GRB 080319B");
  const far = seen[seen.length - 1];
  const sky = SKIES.reduce((b, [m, name]) => (m <= limit + 1e-9 ? name : b), SKIES[0][1]);
  return `<table class="travel">
      <tr><td>${tr("Himmelen", "The sky")}</td><td><b>${sky}</b>, ${tr("svakeste stjerne", "faintest star")} ${fmt1.format(limit)}</td></tr>
      ${rows}
    </table>
    <p class="muted">${
      far
        ? tr(
            `Fra Norge er det lengste du ser nå ${far.name}, lys som dro for ${yearsText(far.years)} siden.`,
            `From Norway the farthest you see now is ${far.name}, light that left ${yearsText(far.years)} ago.`,
          )
        : tr(
            "Fra byen ser du ingen andre galakser. Alt du ser, er i Melkeveien.",
            "From the city you see no other galaxies. All you see is in the Milky Way.",
          )
    }</p>`;
}

/** The slider: 0..1000 for limiting magnitude 2.5 to 7.8. */
export const limitOf = (s: number): number => 2.5 + (5.3 * s) / 1000;
export const sliderOfLimit = (m: number): number => Math.round(((m - 2.5) * 1000) / 5.3);

/** The box in the overview. */
export function nakedEyeHtml(limit: number): string {
  return `<div class="kicker spaced">${tr("Det fjerneste du kan se med øyet", "The farthest you can see with the naked eye")}</div>
    <p class="muted">${tr(
      "Hvor langt du ser uten kikkert, avhenger av hvor mørk himmelen er. Velg et sted, og se hva du kan se og hvor lenge lyset har reist.",
      "How far you see without binoculars depends on how dark the sky is. Pick a place, and see what you can see and how long the light has travelled.",
    )}</p>
    <label class="roche-slider">${tr("Hvor mørkt", "How dark")}
      <input type="range" data-naked-eye min="0" max="1000" value="${sliderOfLimit(limit)}"/></label>
    <div class="row life-presets">${SKIES.map(([m, name]) => `<button type="button" class="btn ghost" data-act="naked-eye" data-m="${m}">${name}</button>`).join("")}</div>
    <div data-naked-eye-out>${nakedEyeOut(limit)}</div>
    <p class="note">${tr(
      "En galakse sprer lyset sitt, så den trenger mørkere himmel enn en stjerne like sterk; tersklene her er avrundet. Det fjerneste noen har sett med øyet, er gammaglimtet GRB 080319B: rundt styrke 5,8 i et halvt minutt, lys som hadde reist i 7,5 milliarder år (Racusin mfl. 2008). Det ble fanget av automatiske kameraer; ingen vet om noen faktisk så det.",
      "A galaxy spreads its light, so it needs a darker sky than a star just as bright; the thresholds here are rounded. The farthest thing anyone has seen with the naked eye is the gamma-ray burst GRB 080319B: about magnitude 5.8 for half a minute, light that had travelled for 7.5 billion years (Racusin et al. 2008). It was caught by automatic cameras; nobody knows if anyone actually saw it.",
    )}</p>`;
}
