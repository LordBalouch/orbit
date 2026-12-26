/* ORBIT, theme: sizes. Every thing measured in something you know: you, a proton, an atom, a
   blood cell, the Earth, the Sun or the Milky Way. The label under each thing says it briefly
   («109 × Jorda», «Jorda ÷ 3,7»), the card in a sentence. «Nearest» picks, for each thing, the
   yardstick closest to it in size. */

import { LOCALE, tr } from "../shared/language.ts";
import { superscript, unsure, type Thing } from "./things.ts";

export interface Yardstick {
  key: string;
  size: number;
  /** In a label: «Jorda», «deg». */
  short: string;
  /** In a list to pick from. */
  name: string;
  /** At the start of a sentence: «Jorda», «Du». */
  subject: string;
  /** After «som»: «Jorda», «deg». */
  object: string;
}

/** key, then the short, list, subject and object names in Norwegian and English. */
const STICKS: readonly (readonly [string, string, string, string, string, string])[] = [
  ["proton", "proton", "proton", "Et proton", "A proton", "et proton"],
  ["hydrogen", "H-atom", "H atom", "Et hydrogenatom", "A hydrogen atom", "et hydrogenatom"],
  [
    "red-blood-cell",
    "blodlegeme",
    "blood cell",
    "Et rødt blodlegeme",
    "A red blood cell",
    "et rødt blodlegeme",
  ],
  ["earth", "Jorda", "Earth", "Jorda", "The Earth", "Jorda"],
  ["sun", "sola", "Sun", "Sola", "The Sun", "sola"],
  ["milky-way", "Melkeveien", "Milky Way", "Melkeveien", "The Milky Way", "Melkeveien"],
];

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The yardsticks, you first (as tall as you said you are). */
export function yardsticks(things: readonly Thing[], heightCm: number): Yardstick[] {
  const you: Yardstick = {
    key: "you",
    size: heightCm / 100,
    short: tr("deg", "you"),
    name: tr("Deg", "You"),
    subject: tr("Du", "You"),
    object: tr("deg", "you"),
  };
  return [
    you,
    ...STICKS.map(([key, shortNo, shortEn, nameNo, nameEn, objectNo]) => {
      const name = tr(nameNo, nameEn);
      return {
        key,
        size: things.find((t) => t.key === key)?.size ?? 1,
        short: tr(shortNo, shortEn),
        name,
        subject: name,
        object: tr(objectNo, lower(nameEn)),
      };
    }),
  ];
}

/** The yardstick closest in size to a thing, other than the thing itself. */
export function nearestStick(thing: Thing, sticks: readonly Yardstick[]): Yardstick {
  let best = sticks[0];
  let bestGap = Infinity;
  for (const stick of sticks) {
    if (stick.key === thing.key) continue;
    const gap = Math.abs(Math.log(thing.size / stick.size));
    if (gap < bestGap) {
      best = stick;
      bestGap = gap;
    }
  }
  return best;
}

const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const fmt3 = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });

/** A ratio as plain text: 3,7 · 109 · 63 100 · 1,2 millioner · 3,4 · 10²⁶. */
export function ratioText(x: number): string {
  if (x < 10) return fmt1.format(x);
  if (x < 1e6) return fmt3.format(x);
  if (x < 1e9) return tr(`${fmt3.format(x / 1e6)} millioner`, `${fmt3.format(x / 1e6)} million`);
  if (x < 1e12) return tr(`${fmt3.format(x / 1e9)} milliarder`, `${fmt3.format(x / 1e9)} billion`);
  const e = Math.floor(Math.log10(x));
  const m = fmt1.format(x / 10 ** e);
  return m === "10"
    ? `10${superscript(e + 1)}`
    : m === "1"
      ? `10${superscript(e)}`
      : `${m} · 10${superscript(e)}`;
}

/** Within this factor, two sizes count as about the same. */
const ABOUT = 1.5;

/** The short form for a label: «109 × Jorda», «Jorda ÷ 3,7», «≈ Jorda»; empty when the thing
    is the yardstick, or its size only a limit or a guess. */
export function compareLabel(thing: Thing, stick: Yardstick): string {
  if (stick.key === thing.key || unsure(thing)) return "";
  const x = thing.size / stick.size;
  if (x < ABOUT && x > 1 / ABOUT) return `≈ ${stick.short}`;
  return x >= 1 ? `${ratioText(x)} × ${stick.short}` : `${stick.short} ÷ ${ratioText(1 / x)}`;
}

/** The same in a sentence, for the card. */
export function compareSentence(thing: Thing, stick: Yardstick): string {
  if (unsure(thing)) return "";
  if (stick.key === thing.key) return tr("Dette er målestokken.", "This is the yardstick.");
  const x = thing.size / stick.size;
  if (x < ABOUT && x > 1 / ABOUT)
    return tr(`Omtrent like stor som ${stick.object}.`, `About the size of ${stick.object}.`);
  if (x >= 1)
    return tr(
      `${ratioText(x)} ganger så stor som ${stick.object}.`,
      `${ratioText(x)} times the size of ${stick.object}.`,
    );
  return tr(
    `${stick.subject} er ${ratioText(1 / x)} ganger så stor.`,
    `${stick.subject} ${stick.key === "you" ? "are" : "is"} ${ratioText(1 / x)} times bigger.`,
  );
}
