/* ORBIT, theme: the cosmic calendar. The poster: the twelve painted months three across and four
   down, with thin lines, the names of the months and the events written in their days. It lies on
   the floor in 3D, and can be saved as a picture to print, A2 with a title at the top. */

import { tr } from "../shared/language.ts";
import { SPAN, YEARS_PER_SECOND, YEAR_SECONDS, type EventKind } from "./timeline.ts";
import { momentOf, todayCell } from "./sheets.ts";
import { HISTORY, KINDS, MONTHS, shortAgo, unitsText, yearsText } from "./words.ts";

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
import { creditText, loadPictures, paintMonth, pictureOf } from "./month-pictures.ts";
import { iconPath } from "./icons.ts";
import {
  FLOOR_DEPTH,
  FLOOR_WIDTH,
  HEADER,
  MONTH_WIDTH,
  dayOfMoment,
  dayPlace,
  firstDay,
  monthCorner,
} from "./floor-layout.ts";

interface PosterEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
}

const DAY = 86400;
/** Metres of dark around the months. */
export const MARGIN = 0.6;
const POSTER_WIDTH = FLOOR_WIDTH + MARGIN * 2;
const POSTER_DEPTH = FLOOR_DEPTH + MARGIN * 2;
const SANS = "Inter, system-ui, sans-serif";

/** The events of each day of this year, oldest first, or of the next year, soonest first. */
export function eventsByDay(events: readonly PosterEvent[], next = false): Map<number, number[]> {
  const byDay = new Map<number, number[]>();
  events.forEach((e, i) => {
    if (e.age < 0 !== next) return;
    const day = dayOfMoment(momentOf(e.age) - (next ? YEAR_SECONDS : 0));
    byDay.set(day, [...(byDay.get(day) ?? []), i]);
  });
  return byDay;
}

/** The age in years of the middle of a day of the year, or of the next (negative). */
export const ageOfDay = (day: number, next = false) =>
  (next ? -(day + 0.5) * DAY : YEAR_SECONDS - (day + 0.5) * DAY) * YEARS_PER_SECOND;

/** Cut a text to a width, with an ellipsis. */
function fit(g: CanvasRenderingContext2D, text: string, width: number): string {
  if (g.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && g.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut}…`;
}

/** The poster, so many pixels a metre, from so far down the canvas: the paintings, lines and
    names, and the events written in the days. */
export function paintPoster(
  g: CanvasRenderingContext2D,
  px: number,
  down: number,
  events: readonly PosterEvent[],
  next = false,
): void {
  const m = (metres: number) => metres * px;
  const byDay = eventsByDay(events, next);
  const left = -FLOOR_WIDTH / 2 - MARGIN;
  const top = -FLOOR_DEPTH / 2 - MARGIN;
  const x = (metres: number) => m(metres - left);
  const z = (metres: number) => down + m(metres - top);
  g.fillStyle = "#03060c";
  g.fillRect(0, down, m(POSTER_WIDTH), m(POSTER_DEPTH));
  const today = todayCell();
  const todayDay = firstDay(today.month) + today.day - 1;
  for (let month = 0; month < 12; month++) {
    const c = monthCorner(month);
    const [mx, mz, mw, md] = [x(c.x), z(c.z), m(MONTH_WIDTH), m(HEADER + 6)];
    paintMonth(g, month, mx, mz, mw, md, next);
    g.fillStyle = next ? "rgba(30,4,28,0.55)" : "rgba(2,6,14,0.45)";
    g.fillRect(mx, mz, mw, md);
    // What the picture is and who made it, in the last row, which is always empty at the end.
    g.font = `italic 300 ${m(0.14)}px ${SANS}`;
    g.textAlign = "right";
    g.fillStyle = "rgba(255,255,255,0.7)";
    g.fillText(
      fit(g, creditText(pictureOf(month, next)), m(4.6)),
      mx + mw - m(0.12),
      mz + md - m(0.12),
    );
    g.textAlign = "left";
    g.shadowColor = "rgba(0,0,0,0.9)";
    g.shadowBlur = m(0.05);
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    g.font = `300 ${m(0.8)}px ${SANS}`;
    g.fillText(MONTHS[month].toUpperCase(), mx + m(0.2), mz + m(0.92));
    if (next) {
      const after = g.measureText(MONTHS[month].toUpperCase()).width;
      g.font = `300 ${m(0.3)}px ${SANS}`;
      g.fillStyle = "#f9a8d4";
      g.fillText(tr("neste år", "next year"), mx + m(0.35) + after, mz + m(0.92));
    }
    g.font = `${m(0.2)}px JetBrains Mono, ui-monospace, monospace`;
    g.textAlign = "right";
    g.fillStyle = "rgba(255,255,255,0.8)";
    g.fillText(shortAgo(ageOfDay(firstDay(month), next)), mx + mw - m(0.15), mz + m(0.4));
    g.textAlign = "left";
    // The lines between the days.
    g.shadowBlur = 0;
    g.strokeStyle = "rgba(255,255,255,0.3)";
    g.lineWidth = 2;
    g.beginPath();
    for (let k = 0; k <= 7; k++) {
      g.moveTo(mx + m(k), mz + m(HEADER));
      g.lineTo(mx + m(k), mz + md);
    }
    for (let k = 0; k <= 6; k++) {
      g.moveTo(mx, mz + m(HEADER + k));
      g.lineTo(mx + mw, mz + m(HEADER + k));
    }
    g.stroke();
    g.shadowBlur = m(0.05);
    const days = month === 11 ? 31 : firstDay(month + 1) - firstDay(month);
    for (let d = 0; d < days; d++) {
      const day = firstDay(month) + d;
      const p = dayPlace(day);
      const [dx, dz] = [x(p.x - 0.5), z(p.z - 0.5)];
      const list = byDay.get(day) ?? [];
      if (list.length) {
        g.shadowBlur = 0;
        g.fillStyle = "rgba(0,0,0,0.3)";
        g.fillRect(dx + 1, dz + 1, m(1) - 2, m(1) - 2);
        g.shadowBlur = m(0.05);
      }
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.font = `italic 300 ${m(0.22)}px ${SANS}`;
      g.fillText(String(d + 1), dx + m(0.06), dz + m(0.24));
      if (day === todayDay && !next) {
        g.strokeStyle = "#7dd3fc";
        g.lineWidth = m(0.04);
        g.strokeRect(dx + m(0.03), dz + m(0.03), m(0.94), m(0.94));
        g.fillStyle = "#7dd3fc";
        g.font = `600 ${m(0.13)}px ${SANS}`;
        g.textAlign = "right";
        g.fillText(tr("I DAG", "TODAY"), dx + m(0.92), dz + m(0.22));
        g.textAlign = "left";
      }
      // The latest three events, the name running on into empty days of the week.
      let room = 1;
      while (
        dayPlace(day + room).z === p.z &&
        room < 4 &&
        d + room < days &&
        !byDay.has(day + room)
      )
        room++;
      // The latest event's picture in the top right corner.
      const path = list.length ? iconPath(events[list[list.length - 1]].key) : "";
      if (path) {
        g.save();
        g.translate(dx + m(0.6), dz + m(0.06));
        g.scale(m(0.33) / 24, m(0.33) / 24);
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.lineWidth = 1.6;
        g.lineCap = "round";
        g.lineJoin = "round";
        g.stroke(new Path2D(path));
        g.restore();
      }
      const shown = list.slice(-3);
      const more = list.length - shown.length;
      let line = dz + m(0.44);
      g.font = `600 ${m(0.13)}px ${SANS}`;
      if (more) {
        g.fillStyle = "rgba(255,255,255,0.75)";
        g.fillText(tr(`+ ${more} tidligere`, `+ ${more} earlier`), dx + m(0.1), line);
        line += m(0.17);
      }
      for (const i of shown) {
        g.fillStyle = KINDS[events[i].kind].color;
        g.fillRect(dx + m(0.06), line - m(0.12), m(0.025), m(0.15));
        g.fillStyle = "#fff";
        g.fillText(fit(g, events[i].name, m(room - 0.18)), dx + m(0.11), line);
        line += m(0.17);
      }
    }
    g.shadowBlur = 0;
  }
}

/** Paint the poster at print size with a title over it, and save it as a JPEG. */
export async function downloadPoster(events: readonly PosterEvent[]): Promise<void> {
  const px = 160;
  const title = 4.2; // metres of title above the months
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(POSTER_WIDTH * px);
  canvas.height = Math.round((POSTER_DEPTH + title) * px);
  const g = canvas.getContext("2d");
  if (!g) return;
  g.fillStyle = "#03060c";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.textAlign = "center";
  g.fillStyle = "#fff";
  g.font = `200 ${1.3 * px}px ${SANS}`;
  g.fillText(tr("DEN KOSMISKE KALENDEREN", "THE COSMIC CALENDAR"), canvas.width / 2, 2.1 * px);
  g.fillStyle = "rgba(255,255,255,0.75)";
  g.font = `300 ${0.55 * px}px ${SANS}`;
  g.fillText(
    tr(
      `${capital(HISTORY)}, ${yearsText(SPAN)}, som ett år: i dag er midnatt nyttårsaften`,
      `${capital(HISTORY)}, ${yearsText(SPAN)}, as one year: today is midnight on New Year's Eve`,
    ),
    canvas.width / 2,
    3.2 * px,
  );
  g.textAlign = "left";
  await loadPictures();
  paintPoster(g, px, title * px, events);
  g.textAlign = "right";
  g.fillStyle = "rgba(255,255,255,0.5)";
  g.font = `${0.28 * px}px ${SANS}`;
  g.fillText(
    tr(
      `ORBIT · etter Carl Sagan (1977) · ${unitsText()}`,
      `ORBIT · after Carl Sagan (1977) · ${unitsText()}`,
    ),
    canvas.width - 0.6 * px,
    canvas.height - 0.2 * px,
  );
  return new Promise((done) =>
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const link = document.createElement("a");
          link.href = URL.createObjectURL(blob);
          link.download = tr("kosmisk-kalender.jpg", "cosmic-calendar.jpg");
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 10000);
        }
        done();
      },
      "image/jpeg",
      0.9,
    ),
  );
}
