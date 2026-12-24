/* ORBIT level 4: «Melkeveiens historie som ett døgn». The Milky Way's 13.6 billion years squeezed
   into 24 hours: one hour is 567 million years, one second 157,000 years. The events: the oldest
   stars, about 13.6 billion years ago; the thick disc starting about 13 (Xiang and Rix 2022);
   Gaia-Enceladus swallowed about 10 (Helmi et al. 2018, Belokurov et al. 2018); the thin disc
   from about 8; passes of the Sagittarius dwarf about 5.7, 1.9 and 1.0 billion years ago, each
   setting off star birth (Ruiz-Lara et al. 2020); the Sun 4.6; the Sun last where it is in its
   orbit some 230 million years ago, as the first dinosaurs appeared; the Large Magellanic Cloud
   at its nearest some 50 million years ago; and people, 300,000 years ago. */

import { LOCALE, tr } from "../shared/language.ts";

const AGE_GYR = 13.6;

const EVENTS: { gyr: number; no: string; en: string }[] = [
  { gyr: 13.6, no: "De eldste stjernene tennes", en: "The oldest stars light up" },
  { gyr: 13, no: "Den tykke skiva begynner", en: "The thick disc begins" },
  { gyr: 10, no: "Gaia-Enceladus blir slukt", en: "Gaia-Enceladus is swallowed" },
  {
    gyr: 8,
    no: "Den tynne skiva, der sola er, begynner",
    en: "The thin disc, where the Sun is, begins",
  },
  {
    gyr: 5.7,
    no: "Sagittarius-dvergen stuper gjennom skiva",
    en: "The Sagittarius dwarf plunges through the disc",
  },
  { gyr: 4.6, no: "Sola blir født", en: "The Sun is born" },
  { gyr: 1.9, no: "Sagittarius kommer igjen", en: "Sagittarius comes back" },
  { gyr: 1, no: "Sagittarius igjen", en: "Sagittarius again" },
  {
    gyr: 0.23,
    no: "Sola var sist her i banen, og de første dinosaurene kom",
    en: "The Sun was last here in its orbit, and the first dinosaurs came",
  },
  { gyr: 0.066, no: "Dinosaurene dør ut", en: "The dinosaurs die out" },
  {
    gyr: 0.05,
    no: "Den store magellanske skyen er nærmest",
    en: "The Large Magellanic Cloud is at its nearest",
  },
  { gyr: 0.0003, no: "Mennesket", en: "People" },
];

/** Clock time in hours (0–24) for something `gyr` billion years ago. */
export const hourOf = (gyr: number): number => 24 * (1 - gyr / AGE_GYR);

/** Billion years ago for a clock time in hours. */
export const gyrAt = (hour: number): number => AGE_GYR * (1 - hour / 24);

/** Clock time as hh:mm:ss. */
const pad = (n: number): string => String(n).padStart(2, "0");

export function clockText(hour: number): string {
  const total = Math.min(Math.round(hour * 3600), 24 * 3600 - 1);
  return `${pad(Math.floor(total / 3600))}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
}

function agoText(gyr: number): string {
  const f = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 2 });
  if (gyr === 1) return tr("1 milliard år siden", "1 billion years ago");
  if (gyr >= 1)
    return `${new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(gyr)} ${tr("milliarder år siden", "billion years ago")}`;
  if (gyr >= 0.001)
    return `${f.format(gyr * 1000)} ${tr("millioner år siden", "million years ago")}`;
  return `${f.format(gyr * 1e6)} ${tr("år siden", "years ago")}`;
}

const c = 100;

function at(h: number, r: number): [number, number] {
  const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
  return [c + Math.cos(a) * r, c + Math.sin(a) * r];
}

function hourLabel(h: number): string {
  if (h % 6 !== 0) return "";
  const [x, y] = at(h, 66);
  return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" class="rc-tick">${h}</text>`;
}

function faceSvg(hour: number): string {
  const ticks = Array.from({ length: 24 }, (_, h) => {
    const [x1, y1] = at(h, 86);
    const [x2, y2] = at(h, h % 6 === 0 ? 76 : 81);
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="gc-mark"/>${hourLabel(h)}`;
  }).join("");
  const dots = EVENTS.map((e) => {
    const [x, y] = at(hourOf(e.gyr), 92);
    const passed = hourOf(e.gyr) <= hour;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" class="day-dot${passed ? " passed" : ""}"/>`;
  }).join("");
  const [hx, hy] = at(hour, 74);
  return `<svg class="day-face" viewBox="0 0 200 200" role="img" aria-label="${tr("Melkeveiens historie på en døgnklokke", "The Milky Way's history on a 24-hour clock")}">
    <circle cx="${c}" cy="${c}" r="88" class="day-ring"/>${ticks}${dots}
    <line x1="${c}" y1="${c}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" class="day-hand"/><circle cx="${c}" cy="${c}" r="3.5" class="day-hub"/></svg>`;
}

/** The part that changes with the hand. */
export function dayOut(hour: number): string {
  const rows = EVENTS.map((e) => {
    const h = hourOf(e.gyr);
    const passed = h <= hour + 1e-9;
    return `<tr class="${passed ? "day-passed" : "day-ahead"}"><td>${clockText(h)}</td><td>${tr(e.no, e.en)}<small> · ${agoText(e.gyr)}</small></td></tr>`;
  }).join("");
  return `${faceSvg(hour)}<p class="day-now">${tr("Klokka", "The clock says")} ${clockText(hour)}: ${hour >= 24 ? tr("nå", "now") : agoText(gyrAt(hour))}</p><table class="travel day-list">${rows}</table>`;
}

/** The box. */
export function dayHtml(hour: number): string {
  return `<div class="kicker spaced">${tr("Melkeveiens historie som ett døgn", "The Milky Way's history as one day")}</div>
    <p class="muted">${tr(
      "Klem Melkeveiens 13,6 milliarder år sammen til ett døgn. Én time er 567 millioner år, ett sekund 157 000 år. Dra viseren.",
      "Squeeze the Milky Way's 13.6 billion years into one day. One hour is 567 million years, one second 157,000 years. Drag the hand.",
    )}</p>
    <label class="roche-slider"><span>${tr("Klokka", "The clock")}</span><input type="range" min="0" max="24" step="0.01" value="${hour}" data-day/></label>
    <div data-day-out>${dayOut(hour)}</div>
    <p class="note">${tr(
      "Sola kom først litt før fire om ettermiddagen, og hele menneskehetens historie får plass i de to siste sekundene før midnatt. Tidene er omtrentlige: Gaia-Enceladus kan ha kommet alt fra 8 til 11 milliarder år siden.",
      "The Sun only arrived a little before four in the afternoon, and all of human history fits in the last two seconds before midnight. The times are rough: Gaia-Enceladus may have come anywhere from 8 to 11 billion years ago.",
    )}</p>`;
}
