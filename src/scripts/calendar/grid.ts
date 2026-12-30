/* ORBIT, theme: the cosmic calendar. The calendar as sheets on a wall: the whole year with its
   twelve months, then a month of days, a day of hours, and on down to the last hundredth of a
   second before midnight. A cell opens the sheet under it, the trail at the top goes back up, and
   «Towards midnight» goes down through the last cell of each by itself. */

import { tr } from "../shared/language.ts";
import { escapeHtml } from "../shared/explorer.ts";
import { YEARS_PER_SECOND, YEAR_SECONDS } from "./timeline.ts";
import { monthPicture } from "./month-art.ts";
import { iconSvg } from "./icons.ts";
import { downloadPoster } from "./poster.ts";
import {
  NEXT_YEAR_SHEET,
  YEAR_SHEET,
  todayCell,
  cellSpan,
  dayOf,
  momentOf,
  monthSheet,
  pathTo,
  pathToMidnight,
  sheetUnder,
  type Sheet,
} from "./sheets.ts";
import { eraAt, erasIn } from "./eras.ts";
import { KINDS, MONTHS, dayText, sig, shortAgo, twoDigits } from "./words.ts";
import type { EventKind } from "./timeline.ts";

interface GridEvent {
  key: string;
  kind: EventKind;
  age: number;
  name: string;
}

const WEEKDAYS = tr("ma ti on to fr lø sø", "Mon Tue Wed Thu Fri Sat Sun").split(" ");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Shown in a cell before «+ n more». */
const IN_CELL = 2;
/** How long each step of «Towards midnight» stays. */
const STEP_MS = 1500;

/** A colour as rgba, for tints (no color-mix in Chrome 90). */
function tint(hex: string, alpha: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** The eras across the sheet, as a strip; one era alone gets its line too. */
function eraStrip(from: number, to: number): string {
  const parts = erasIn(from, to);
  return `<div class="cal-eras">${parts
    .map(({ era, start, end }) => {
      const label = parts.length === 1 ? `<b>${era.name}</b> · ${era.text}` : `<b>${era.name}</b>`;
      return `<span style="left:${(start * 100).toFixed(3)}%;width:${((end - start) * 100).toFixed(3)}%;background:${tint(era.color, 0.3)};border-color:${era.color}" title="${escapeHtml(`${era.name}: ${era.text}`)}">${label}</span>`;
    })
    .join("")}</div>`;
}

/** The time of day of a calendar moment: hh:mm, hh:mm:ss or hh:mm:ss,d. */
function clock(at: number, digits: "min" | "sec" | "tenth"): string {
  const t = at % 86400;
  const h = Math.floor(t / 3600 + 1e-9);
  const m = Math.floor((t % 3600) / 60 + 1e-9);
  const s = Math.floor((t % 60) + 1e-6);
  const hm = `${twoDigits(h)}:${twoDigits(m)}`;
  if (digits === "min") return hm;
  const hms = `${hm}:${twoDigits(s)}`;
  if (digits === "sec") return hms;
  return `${hms}${tr(",", ".")}${Math.floor(((t % 1) + 1e-6) * 10) % 10}`;
}

const dateOf = (at: number) => {
  const { month, day } = dayOf(at);
  return dayText({ month, day: day, time: 0 });
};

/** How long ago a calendar moment is, in years. */
const yearsAt = (at: number) => shortAgo((momentOf(0) - at) * YEARS_PER_SECOND);

/** The name of a sheet, for the trail at the top. */
function sheetName(sheet: Sheet): string {
  switch (sheet.level) {
    case "year":
      return sheet.start ? tr("Neste år", "Next year") : tr("Året", "The year");
    case "month":
      return capital(MONTHS[dayOf(sheet.start).month]);
    case "day":
      return dateOf(sheet.start);
    case "hour":
      return clock(sheet.start, "min");
    case "minute":
      return clock(sheet.start, "min");
    case "second":
      return clock(sheet.start, "sec");
    default:
      return clock(sheet.start, "tenth");
  }
}

/** A cell's own label: the day of the month, or the time it starts. */
function cellLabel(sheet: Sheet, index: number): string {
  const [from] = cellSpan(sheet, index);
  switch (sheet.level) {
    case "month":
      return String(index + 1);
    case "day":
    case "hour":
      return clock(from, "min");
    case "minute":
      return clock(from, "sec");
    case "second":
      return clock(from, "tenth");
    default:
      return `${tr(",", ".")}${twoDigits(Math.round((from % 1) * 100) % 100)}`;
  }
}

/** A cell's full name, for the button that opens it. */
function cellName(sheet: Sheet, index: number): string {
  const [from] = cellSpan(sheet, index);
  if (sheet.level === "year") return capital(MONTHS[index]);
  if (sheet.level === "month") return dateOf(from);
  return `${dateOf(from)} ${tr("kl.", "at")} ${cellLabel(sheet, index)}`;
}

function yearsText(years: number): string {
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

/** What one cell of the sheet is, in calendar time and in years. */
function unitText(sheet: Sheet): string {
  const unit: Record<Sheet["level"], readonly [string, string]> = {
    year: ["én måned", "one month"],
    month: ["én dag", "one day"],
    day: ["én time", "one hour"],
    hour: ["ett minutt", "one minute"],
    minute: ["ett sekund", "one second"],
    second: ["et tidels sekund", "a tenth of a second"],
    tenth: ["et hundredels sekund", "a hundredth of a second"],
  };
  const seconds = sheet.level === "year" ? (365 / 12) * 86400 : sheet.cell;
  const [no, en] = unit[sheet.level];
  const years = yearsText(seconds * YEARS_PER_SECOND);
  return tr(
    `Hver rute er ${no}: ${sheet.level === "year" ? "rundt " : ""}${years}.`,
    `Each square is ${en}: ${sheet.level === "year" ? "about " : ""}${years}.`,
  );
}

interface Grid {
  /** Open the sheets down to an event. */
  showEvent: (index: number) => void;
  /** Mark the event in focus. */
  mark: (index: number) => void;
  /** Go up one sheet; false at the top. */
  up: () => boolean;
  /** Open the sheets down to an age. */
  showAge: (age: number) => void;
  /** Mark when you were born, or nothing. */
  setYou: (age: number | null) => void;
}

interface GridHooks {
  /** Show an event on the card. */
  pick: (index: number) => void;
  /** Start or stop telling the story, and whether it is being told. */
  tell: () => void;
  telling: () => boolean;
  /** Anything else clicked: the story stops. */
  interrupt: () => void;
  /** Open New Year's Eve as a clock. */
  eve: () => void;
}

export function setupGrid(
  root: HTMLElement,
  events: readonly GridEvent[],
  { pick, tell, telling, interrupt, eve }: GridHooks,
): Grid {
  const moments = events.map((e) => momentOf(e.age));
  let path: Sheet[] = [YEAR_SHEET];
  let focus = -1;
  let walking = 0;
  /** Not until setup is done: the card is not ready for the first sheet. */
  let started = false;
  /** When you were born, as a calendar moment, if we know. */
  let youAt: number | null = null;

  /** A month's painting, as a CSS value: small for the year, large for a sheet of its own. Each
      is painted once and kept on the root. */
  const pictured = new Set<string>();
  function art(month: number, large: boolean): string {
    const name = `--art-${large ? "l" : "s"}${month}`;
    if (!pictured.has(name)) {
      const [w, h] = large ? [1280, 760] : [640, 380];
      root.style.setProperty(name, `url(${monthPicture(month, w, h)})`);
      pictured.add(name);
    }
    // A veil over the painting, so the writing on it can be read.
    const veil = large ? 0.42 : 0.22;
    return `background-image:linear-gradient(rgba(2,6,14,${veil}),rgba(2,6,14,${veil})),var(${name})`;
  }

  /** The events in a cell, oldest first. */
  const eventsIn = (sheet: Sheet, index: number): number[] => {
    const [from, to] = cellSpan(sheet, index);
    return moments.flatMap((at, i) => (at >= from && at < to ? [i] : []));
  };

  const eventButton = (i: number) =>
    `<button type="button" class="cal-ev${i === focus ? " on" : ""}" data-ev="${i}" title="${escapeHtml(events[i].name)}" style="--kind:${KINDS[events[i].kind].color}">${iconSvg(events[i].key)}${escapeHtml(events[i].name)}</button>`;

  function eventList(list: number[]): string {
    if (!list.length) return "";
    const shown = list.length > IN_CELL + 1 ? list.slice(-IN_CELL) : list;
    const more = list.length - shown.length;
    return `<div class="cal-evs">${more ? `<span class="cal-more">${tr(`+ ${more} tidligere`, `+ ${more} earlier`)}</span>` : ""}${shown.map(eventButton).join("")}</div>`;
  }

  function miniMonth(year: Sheet, month: number): string {
    const sheet = monthSheet(month, year.start);
    // This year is painted, with the latest event of each day written in; the next is not.
    const painted = !year.start;
    const lists = Array.from({ length: sheet.count }, (_, d) => eventsIn(sheet, d));
    /** How many days a name may run across: its own and the empty ones after it that week. */
    const room = (d: number) => {
      let n = 1;
      while ((sheet.lead + d + n) % 7 && d + n < sheet.count && !lists[d + n].length && n < 4) n++;
      return n;
    };
    const days = lists.map((list, d) => {
      if (!list.length) {
        const era = tint(eraAt(cellSpan(sheet, d)[0]).color, 0.22);
        return painted ? `<i><em>${d + 1}</em></i>` : `<i style="background:${era}">${d + 1}</i>`;
      }
      const last = events[list[list.length - 1]];
      const more = list.length > 1 ? ` <small>+${list.length - 1}</small>` : "";
      return `<i class="ev" style="--kind:${KINDS[last.kind].color};--room:${room(d)}"><em>${d + 1}</em><span>${iconSvg(last.key)}${escapeHtml(last.name)}${more}</span></i>`;
    });
    const blanks = Array.from({ length: sheet.lead }, () => "<b></b>");
    const [from] = cellSpan(year, month);
    const count = eventsIn(year, month).length;
    return `<div class="cal-mini${painted ? " art" : ""}"${painted ? ` style="${art(month, false)}"` : ""}>
      <button type="button" class="cal-open" data-cell="${month}">${capital(MONTHS[month])}</button>
      <span class="cal-age mono">${shortAgo((momentOf(0) - from) * YEARS_PER_SECOND)}</span>
      <div class="cal-days" aria-hidden="true">${[...blanks, ...days].join("")}</div>
      <span class="cal-count">${count ? tr(`${count} ${count === 1 ? "hendelse" : "hendelser"}`, `${count} ${count === 1 ? "event" : "events"}`) : ""}</span>
    </div>`;
  }

  function cell(sheet: Sheet, index: number, painted: boolean): string {
    const [from] = cellSpan(sheet, index);
    const list = eventsIn(sheet, index);
    const opens = sheetUnder(sheet, index) !== null;
    const label = cellLabel(sheet, index);
    const age = (momentOf(0) - from) * YEARS_PER_SECOND;
    const [, to] = cellSpan(sheet, index);
    const you =
      youAt !== null && youAt >= from && youAt < to
        ? `<span class="cal-you">★ ${tr("Du blir født", "You are born")}</span>`
        : "";
    const open = opens
      ? `<button type="button" class="cal-open" data-cell="${index}" aria-label="${tr("Åpne", "Open")} ${escapeHtml(cellName(sheet, index))}">${label}</button>`
      : `<span class="cal-label">${label}</span>`;
    const era = eraAt(from).color;
    const style = `box-shadow:inset 0 3px 0 ${era}${painted ? "" : `;background-color:${tint(era, list.length ? 0.14 : 0.06)}`}`;
    // On a painted sheet, the latest event's picture stands large in the corner, as on a poster.
    const picture =
      painted && list.length ? iconSvg(events[list[list.length - 1]].key, "cal-pic") : "";
    return `<div class="cal-cell${list.length ? " has" : ""}" style="${style}">${picture}${open}<span class="cal-age mono">${shortAgo(age)}</span>${you}${eventList(list)}</div>`;
  }

  function render(fromAbove: boolean, follow = true): void {
    const sheet = path[path.length - 1];
    const trail = path
      .map((s, i) =>
        i === path.length - 1
          ? `<span aria-current="page">${escapeHtml(sheetName(s))}</span>`
          : `<button type="button" class="link" data-depth="${i}">${escapeHtml(sheetName(s))}</button>`,
      )
      .join(' <span class="muted" aria-hidden="true">›</span> ');
    let body: string;
    if (sheet.level === "year") {
      body = `<div class="cal-year">${MONTHS.map((_, m) => miniMonth(sheet, m)).join("")}</div>`;
    } else {
      const head =
        sheet.level === "month"
          ? WEEKDAYS.map((d) => `<span class="cal-wd">${d}</span>`).join("")
          : "";
      const blanks = Array.from({ length: sheet.lead }, () => `<span class="cal-blank"></span>`);
      // Sheets of this year lie on the painting of their month.
      const painted = sheet.start < YEAR_SECONDS;
      const cells = Array.from({ length: sheet.count }, (_, i) => cell(sheet, i, painted));
      const picture = painted ? `;${art(dayOf(sheet.start).month, true)}` : "";
      body = `<div class="cal-cells${painted ? " art" : ""}" data-level="${sheet.level}" style="--cols:${sheet.columns}${picture}">${head}${[...blanks, ...cells].join("")}</div>`;
    }
    root.innerHTML = `<div class="cal-top">
        <nav class="cal-trail" aria-label="${tr("Hvor i kalenderen", "Where in the calendar")}">${trail}</nav>
        <span class="cal-unit">${unitText(sheet)}</span>
        <span class="cal-acts">
          <button type="button" class="btn small" data-act="up"${path.length > 1 ? "" : " disabled"}>${tr("↑ Opp", "↑ Up")}</button>
          <button type="button" class="btn small" data-act="tell">${telling() ? tr("❚❚ Stopp fortellingen", "❚❚ Stop the story") : tr("▶ Fortell", "▶ Tell the story")}</button>
          <button type="button" class="btn small" data-act="eve">${tr("🕛 Nyttårsaften", "🕛 New Year's Eve")}</button>
          <button type="button" class="btn small primary" data-act="midnight">${walking ? tr("❚❚ Stopp", "❚❚ Stop") : tr("▶ Mot midnatt", "▶ Towards midnight")}</button>
        </span>
      </div>
      ${sheet.level === "year" ? yearBar(sheet) : ""}
      ${eraStrip(cellSpan(sheet, 0)[0], cellSpan(sheet, sheet.count - 1)[1])}
      <div class="cal-sheet${fromAbove ? " cal-in" : ""}">${body}</div>`;
    // The card follows: the event in focus if it is on this sheet, else the latest one here.
    const [from, to] = [cellSpan(sheet, 0)[0], cellSpan(sheet, sheet.count - 1)[1]];
    const here = moments.flatMap((at, i) => (at >= from && at < to ? [i] : []));
    if (follow && started && here.length && !here.includes(focus)) pick(here[here.length - 1]);
  }

  /** On the year: the way to the other year, and what today's date is in the calendar. */
  function yearBar(sheet: Sheet): string {
    if (sheet.start)
      return `<div class="cal-yearbar"><button type="button" class="link" data-act="this-year">${tr("← Dette året", "← This year")}</button>
        <span>${tr("Neste år er det som kommer, fra midnatt. De siste stjernene slukner først om rundt 100 billioner år: 7 000 kalenderår fram.", "Next year is what is to come, from midnight. The last stars go out only in about 100 trillion years: 7,000 calendar years ahead.")}</span></div>`;
    const { month, day } = todayCell();
    const today = sheetUnder(YEAR_SHEET, month);
    const [from, to] = today ? cellSpan(today, day - 1) : [0, 0];
    const names = moments.flatMap((at, i) => (at >= from && at < to ? [events[i].name] : []));
    const date = dateOf(from);
    const era = eraAt(from);
    const inEra =
      era === eraAt(0)
        ? tr("før jorda fantes", "before the Earth existed")
        : tr(`i ${era.name}`, `in the ${era.name}`);
    return `<div class="cal-yearbar">
        <span>${tr(
          `I dag er det ${date}. I den kosmiske kalenderen er det dagen for ${yearsAt(from)} til ${yearsAt(to)} siden, ${inEra}`,
          `Today is ${date}. In the cosmic calendar that is the day from ${yearsAt(from)} to ${yearsAt(to)} ago, ${inEra}`,
        )}${names.length ? `: ${escapeHtml(names.join(", "))}.` : "."}</span>
        <button type="button" class="link" data-act="today">${tr("Vis dagen", "Show the day")}</button>
        <button type="button" class="link" data-act="poster">${tr("⤓ Last ned plakaten", "⤓ Download the poster")}</button>
        <button type="button" class="link" data-act="next-year">${tr("Neste år →", "Next year →")}</button>
      </div>`;
  }

  function go(next: Sheet[], fromAbove = false): void {
    path = next;
    render(fromAbove);
  }

  function stopWalking(): void {
    if (!walking) return;
    clearTimeout(walking);
    walking = 0;
    render(false);
  }

  /** Down through the last cell of each sheet, one step at a time, lighting the cell first. */
  function walk(): void {
    const all = pathToMidnight();
    const depth = path.length;
    if (depth >= all.length) {
      walking = 0;
      render(false);
      return;
    }
    const last = root.querySelectorAll(".cal-open");
    last[last.length - 1]?.closest(".cal-mini, .cal-cell")?.classList.add("cal-next");
    walking = window.setTimeout(() => {
      walking = window.setTimeout(walk, STEP_MS);
      go(all.slice(0, depth + 1), true);
    }, 600);
  }

  root.addEventListener("click", (e) => {
    const from = e.target as Element;
    const ev = from.closest<HTMLElement>("[data-ev]");
    const open = from.closest<HTMLElement>("[data-cell]");
    const crumb = from.closest<HTMLElement>("[data-depth]");
    const act = from.closest<HTMLElement>("[data-act]")?.dataset.act;
    if (act === "tell") {
      stopWalking();
      tell();
      render(false);
      return;
    }
    if (ev || open || crumb || act) interrupt();
    if (act === "midnight") {
      if (walking) stopWalking();
      else {
        // From where we are, if it is on the way to midnight; else from the top.
        const all = pathToMidnight();
        const onTheWay = path.every(
          (s, i) => all[i] && all[i].start === s.start && all[i].level === s.level,
        );
        if (!onTheWay || path.length >= all.length) go([YEAR_SHEET]);
        walking = 1;
        render(false);
        walk();
      }
      return;
    }
    stopWalking();
    if (ev) pick(Number(ev.dataset.ev));
    else if (open) {
      const under = sheetUnder(path[path.length - 1], Number(open.dataset.cell));
      if (under) go([...path, under], true);
    } else if (crumb) go(path.slice(0, Number(crumb.dataset.depth) + 1));
    else if (act === "up" && path.length > 1) go(path.slice(0, -1));
    else if (act === "next-year") go([NEXT_YEAR_SHEET], true);
    else if (act === "this-year") go([YEAR_SHEET], true);
    else if (act === "eve") eve();
    else if (act === "poster") {
      const button = from.closest<HTMLButtonElement>("[data-act]");
      if (!button || button.disabled) return;
      button.disabled = true;
      button.textContent = tr("Maler plakaten …", "Painting the poster …");
      // A moment first, so the text shows before the painting holds the page up.
      setTimeout(() => {
        void downloadPoster(events).then(() => {
          button.disabled = false;
          button.textContent = tr("⤓ Last ned plakaten", "⤓ Download the poster");
        });
      }, 50);
    } else if (act === "today") {
      const { month, day } = todayCell();
      const days = monthSheet(month);
      const hours = sheetUnder(days, day - 1);
      if (hours) go([YEAR_SHEET, days, hours], true);
    }
  });

  go(path);
  started = true;
  return {
    showEvent(index) {
      focus = index;
      const target = pathTo(events[index].age);
      const same =
        target.length === path.length &&
        target.every((s, i) => s.level === path[i].level && s.start === path[i].start);
      if (same) render(false);
      else go(target, target.length > path.length);
    },
    mark(index) {
      if (index === focus) return;
      focus = index;
      for (const b of root.querySelectorAll<HTMLElement>("[data-ev]"))
        b.classList.toggle("on", Number(b.dataset.ev) === index);
    },
    showAge(age) {
      go(pathTo(age), true);
    },
    setYou(age) {
      youAt = age === null ? null : momentOf(age);
      // Only the star moves; the card stays.
      render(false, false);
    },
    up() {
      stopWalking();
      if (path.length < 2) return false;
      go(path.slice(0, -1));
      return true;
    },
  };
}
