/* ORBIT, theme: the cosmic calendar. A real picture behind each month, of the universe or the
   Earth at the time: photographs from Hubble, Webb, ESO and NASA, artists' impressions made for
   them, and old paintings of life in the past that are free to use. Each picture has an age, and
   a month gets the one nearest its middle, so the same pictures serve the calendars of the
   universe, the Earth, the animals and the humans. Sources and licences: pictures.ts and the
   README. */

import { tr } from "../shared/language.ts";
import { MONTH_DAYS, SCALE, SPAN } from "./timeline.ts";
import { PICTURES, type Picture } from "./pictures.ts";

const DIR = "img/calendar/";

/** The ages (years before now, negative in the future) a month runs from and to. */
export function monthAges(month: number, span: number, next = false): [number, number] {
  let first = 0;
  for (let m = 0; m < month; m++) first += MONTH_DAYS[m];
  const at = (day: number) => (next ? -span * (day / 365) : span * (1 - day / 365));
  return [at(first), at(first + MONTH_DAYS[month])];
}

/** The picture for a time: of those from the time, the one nearest its middle; if there are
    none, the nearest. */
export function pickPicture(pictures: readonly Picture[], from: number, to: number): Picture {
  const middle = (from + to) / 2;
  const [low, high] = from < to ? [from, to] : [to, from];
  const off = (p: Picture) => {
    const inside = p.age >= low && p.age <= high;
    // Pictures from the time come first, then by how far they are from it.
    if (inside) return Math.abs(p.age - middle) / (high - low) - 1;
    return Math.min(Math.abs(p.age - low), Math.abs(p.age - high)) / (high - low);
  };
  let best = pictures[0];
  for (const p of pictures) if (off(p) < off(best)) best = p;
  return best;
}

/** Months whose picture is chosen by hand: the Big Bang's afterglow to begin the universe's year,
    the young Sun's disc in its September and the Earth as it is now to end it, as on Sagan's
    calendar; the dinosaurs in the Earth's December, and the humans' own December in a cave. */
const CHOSEN: Readonly<Record<string, string>> = {
  "universe:0": "cmb.jpg",
  "universe:8": "hl-tauri.jpg",
  "universe:11": "blue-marble.jpg",
  "earth:11": "dinosaurs.jpg",
  "humans:11": "font-de-gaume.jpg",
};

/** A calendar's picture for a month, this year or the next. */
export function pictureFor(scale: string, span: number, month: number, next = false): Picture {
  const chosen = next ? undefined : CHOSEN[`${scale}:${month}`];
  const picked = chosen && PICTURES.find((p) => p.file === chosen);
  return picked || pickPicture(PICTURES, ...monthAges(month, span, next));
}

/** This calendar's picture for a month, this year or the next. */
export const pictureOf = (month: number, next = false): Picture =>
  pictureFor(SCALE, SPAN, month, next);

/** Where a picture is, as a full address (a CSS url() in a custom property needs one). The small
    copy (640 px, `make calendar-small`) is for the year, where twelve show at once. */
export const pictureUrl = (p: Picture, small = false): string => {
  const path = DIR + (small ? "small/" : "") + p.file;
  return typeof document === "undefined" ? path : new URL(path, document.baseURI).href;
};

/** Who took or made a picture, and its title, for the reader. */
export const creditText = (p: Picture): string => `${tr(p.no, p.en)} · ${p.credit}`;

const images = new Map<string, HTMLImageElement>();
function imageOf(p: Picture): HTMLImageElement {
  let image = images.get(p.file);
  if (!image) {
    image = new Image();
    image.decoding = "async";
    image.src = pictureUrl(p);
    images.set(p.file, image);
  }
  return image;
}

/** Load this calendar's pictures, this year's and the next's, to paint them on a canvas. */
export function loadPictures(): Promise<void> {
  const all: Promise<void>[] = [];
  for (let month = 0; month < 12; month++)
    for (const next of [false, true]) {
      const image = imageOf(pictureOf(month, next));
      all.push(image.complete ? Promise.resolve() : image.decode().catch(() => undefined));
    }
  return Promise.all(all).then(() => undefined);
}

/** Paint a month's picture into a w by h area at (x, y), cut to fill it; dark until it is in. */
export function paintMonth(
  g: CanvasRenderingContext2D,
  month: number,
  x: number,
  y: number,
  w: number,
  h: number,
  next = false,
): void {
  const p = pictureOf(month, next);
  const image = imageOf(p);
  g.fillStyle = "#050a16";
  g.fillRect(x, y, w, h);
  if (!image.complete || !image.naturalWidth) return;
  const [iw, ih] = [image.naturalWidth, image.naturalHeight];
  const scale = Math.max(w / iw, h / ih);
  const [sw, sh] = [w / scale, h / scale];
  const [fx, fy] = p.focus ?? [0.5, 0.5];
  const sx = Math.min(Math.max(fx * iw - sw / 2, 0), iw - sw);
  const sy = Math.min(Math.max(fy * ih - sh / 2, 0), ih - sh);
  g.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}
