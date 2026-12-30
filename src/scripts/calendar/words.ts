/* ORBIT, theme: the cosmic calendar. The words and numbers both views use: the kinds of event,
   the months, how long ago, and dates and times in the calendar. */

import { EN, LOCALE, tr } from "../shared/language.ts";
import {
  SCALE,
  SPAN,
  YEARS_PER_SECOND,
  calendarDate,
  secondsBeforeMidnight,
  type CalendarDate,
  type EventKind,
} from "./timeline.ts";

export const KINDS: Record<EventKind, { label: string; color: string }> = {
  cosmos: { label: tr("Universet", "The universe"), color: "#c4b5fd" },
  earth: { label: tr("Jorda", "The Earth"), color: "#22d3ee" },
  life: { label: tr("Livet", "Life"), color: "#4ade80" },
  human: { label: tr("Menneskene", "People"), color: "#fbbf24" },
  future: { label: tr("Framtida", "The future"), color: "#f472b6" },
};
export const MONTHS = EN
  ? [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ]
  : [
      "januar",
      "februar",
      "mars",
      "april",
      "mai",
      "juni",
      "juli",
      "august",
      "september",
      "oktober",
      "november",
      "desember",
    ];
export const SHORT_MONTHS = MONTHS.map((m) => m.slice(0, 3));

export const sig = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
export const fmt2 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
export const twoDigits = (n: number) => String(n).padStart(2, "0");

export function agoText(years: number): string {
  if (years < 0) {
    const ahead = agoText(-years);
    return EN
      ? `in ${ahead.replace(" ago", "")}`
      : `om ${ahead.replace(/^for /, "").replace(" siden", "")}`;
  }
  if (years >= 1e9)
    return tr(
      `for ${sig.format(years / 1e9)} milliarder år siden`,
      `${sig.format(years / 1e9)} billion years ago`,
    );
  if (years >= 1e6)
    return tr(
      `for ${sig.format(years / 1e6)} millioner år siden`,
      `${sig.format(years / 1e6)} million years ago`,
    );
  const n = sig.format(Math.round(years));
  return tr(`for ${n} år siden`, `${n} years ago`);
}

export function shortAgo(years: number): string {
  if (years < 0) return tr(`om ${shortAgo(-years)}`, `in ${shortAgo(-years)}`);
  if (years >= 1e9)
    return tr(`${sig.format(years / 1e9)} mrd. år`, `${sig.format(years / 1e9)} bn yr`);
  if (years >= 1e6)
    return tr(`${sig.format(years / 1e6)} mill. år`, `${sig.format(years / 1e6)}M yr`);
  if (years >= 1e4) return tr(`${sig.format(years)} år`, `${sig.format(years / 1e3)}k yr`);
  const n = sig.format(Math.round(years));
  return tr(`${n} år`, `${n} yr`);
}

export const dayText = (date: CalendarDate, months = MONTHS) =>
  EN ? `${date.day} ${months[date.month]}` : `${date.day}. ${months[date.month]}`;

/** The time of day, as precise as it needs to be this close to midnight. */
function clockText(time: number, before: number): string {
  const h = Math.floor(time / 3600);
  const m = Math.floor((time % 3600) / 60);
  const s = time % 60;
  if (before > 3600) return `${twoDigits(h)}:${twoDigits(m)}`;
  if (before > 60) return `${twoDigits(h)}:${twoDigits(m)}:${twoDigits(Math.floor(s))}`;
  return `${twoDigits(h)}:${twoDigits(m)}:${fmt2.format(Math.min(59.99, Math.floor(s * 100 + 1e-6) / 100)).padStart(5, "0")}`;
}

export function whenText(age: number): string {
  if (age < 0) {
    // In the next year: the same date as an age that far after the Big Bang.
    const next = calendarDate(SPAN + age);
    const after = -secondsBeforeMidnight(age);
    const day = tr(`${dayText(next)} neste år`, `${dayText(next)} next year`);
    if (after > 2 * 86400) return day;
    return tr(
      `${day} kl. ${clockText(next.time, after)}`,
      `${day}, ${clockText(next.time, after)}`,
    );
  }
  const date = calendarDate(age);
  const before = secondsBeforeMidnight(age);
  if (before > 2 * 86400) return dayText(date);
  const clock = clockText(date.time, before);
  return tr(`${dayText(date)} kl. ${clock}`, `${dayText(date)}, ${clock}`);
}

/** Whose history the year is, in each calendar. */
const HISTORIES = {
  universe: ["universets historie", "the history of the universe"],
  earth: ["jordas historie", "the history of the Earth"],
  animals: ["dyrenes historie", "the history of the animals"],
  humans: ["menneskenes historie", "the history of humans"],
} as const;
/** The history this calendar squeezes into a year, in words: "universets historie". */
export const HISTORY = tr(HISTORIES[SCALE][0], HISTORIES[SCALE][1]);

/** The line under an event: when it would be if the history were one year. */
export function relationText(age: number): string {
  return age < 0
    ? tr(
        `Hvis ${HISTORY} var ett år, skjer dette ${afterText(-age)}.`,
        `If ${HISTORY} were one year, this happens ${afterText(-age)}.`,
      )
    : tr(
        `Hvis ${HISTORY} var ett år, skjedde dette ${beforeText(age)}.`,
        `If ${HISTORY} were one year, this happened ${beforeText(age)}.`,
      );
}

/** How long a stretch of the calendar is in years: "1,6 millioner år". */
export function yearsText(years: number): string {
  if (years >= 1e9)
    return tr(
      `${sig.format(years / 1e9)} milliarder år`,
      `${sig.format(years / 1e9)} billion years`,
    );
  if (years >= 1e6)
    return tr(
      `${sig.format(years / 1e6)} millioner år`,
      `${sig.format(years / 1e6)} million years`,
    );
  return tr(`${sig.format(years)} år`, `${sig.format(years)} years`);
}

/** What a day, an hour and a second of the calendar are, in years. */
export const unitsText = (): string =>
  tr(
    `én dag er ${yearsText(YEARS_PER_SECOND * 86400)}, én time ${yearsText(YEARS_PER_SECOND * 3600)}, ett sekund ${yearsText(YEARS_PER_SECOND)}`,
    `a day is ${yearsText(YEARS_PER_SECOND * 86400)}, an hour ${yearsText(YEARS_PER_SECOND * 3600)}, a second ${yearsText(YEARS_PER_SECOND)}`,
  );

/** How long after midnight, in the next year, for years from now. */
function afterText(years: number): string {
  const s = secondsBeforeMidnight(years);
  if (s >= 2 * 86400)
    return tr(
      `${fmt1.format(s / 86400)} dager ut i neste år`,
      `${fmt1.format(s / 86400)} days into next year`,
    );
  if (s >= 2 * 3600)
    return tr(
      `${fmt1.format(s / 3600)} timer etter midnatt`,
      `${fmt1.format(s / 3600)} hours after midnight`,
    );
  return tr(
    `${fmt1.format(s / 60)} minutter etter midnatt`,
    `${fmt1.format(s / 60)} minutes after midnight`,
  );
}

/** How long before midnight, in calendar time. */
function beforeText(age: number): string {
  const s = secondsBeforeMidnight(age);
  if (s >= 2 * 86400)
    return tr(
      `${fmt1.format(s / 86400)} dager før midnatt nyttårsaften`,
      `${fmt1.format(s / 86400)} days before midnight on New Year's Eve`,
    );
  if (s >= 2 * 3600)
    return tr(
      `${fmt1.format(s / 3600)} timer før midnatt`,
      `${fmt1.format(s / 3600)} hours before midnight`,
    );
  if (s >= 120)
    return tr(
      `${fmt1.format(s / 60)} minutter før midnatt`,
      `${fmt1.format(s / 60)} minutes before midnight`,
    );
  return tr(`${fmt2.format(s)} sekunder før midnatt`, `${fmt2.format(s)} seconds before midnight`);
}
