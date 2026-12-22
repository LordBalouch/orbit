/* ORBIT, level 2: who is in orbit where right now, and the calendar of what the spacecraft do
   next. Neither comes from a feed: the list is kept by hand, and says when it was last checked.
   Checked 21 December 2026 against NASA, ESA and the news (MAVEN lost, Odyssey switched off,
   BepiColombo arrived at Mercury, Juno still at work). */

import { escapeHtml as esc } from "../shared/explorer.ts";
import { LOCALE, tr } from "../shared/language.ts";

const CHECKED = "2026-12-21";

type Two = readonly [string, string];
interface Orbiter {
  name: string;
  who: string;
  /** Year it arrived. */
  since: number;
  note?: Two;
}
interface Ended {
  name: string;
  who: string;
  years: string;
  why: Two;
}

/** In orbit (or on the ground) now, by world. */
const ORBITERS: Record<string, readonly Orbiter[]> = {
  Mercury: [
    {
      name: "BepiColombo",
      who: "ESA/JAXA",
      since: 2026,
      note: [
        "kom i bane 21. november 2026; de to sondene MPO og Mio skilles i desember, og målingene begynner i april 2027",
        "arrived in orbit on 21 November 2026; its two orbiters MPO and Mio part in December, and science starts in April 2027",
      ],
    },
  ],
  Moon: [
    { name: "Lunar Reconnaissance Orbiter", who: "NASA", since: 2009 },
    { name: "Chandrayaan-2", who: "ISRO", since: 2019 },
    { name: "Danuri", who: "KARI", since: 2022 },
    {
      name: "CAPSTONE",
      who: "NASA",
      since: 2022,
      note: [
        "prøver ut den langstrakte banen romstasjonen Gateway skal gå i",
        "tries out the long, stretched orbit the Gateway station is to use",
      ],
    },
    {
      name: "Queqiao-2",
      who: "CNSA",
      since: 2024,
      note: [
        "videresender signaler fra landerne på baksiden",
        "relays signals from the landers on the far side",
      ],
    },
  ],
  Mars: [
    { name: "Mars Express", who: "ESA", since: 2003 },
    { name: "Mars Reconnaissance Orbiter", who: "NASA", since: 2006 },
    { name: "ExoMars Trace Gas Orbiter", who: "ESA", since: 2016 },
    { name: "Hope", who: "UAE", since: 2021 },
    { name: "Tianwen-1", who: "CNSA", since: 2021 },
    {
      name: "Curiosity",
      who: "NASA",
      since: 2012,
      note: ["kjører på bakken i Gale-krateret", "drives on the ground in Gale crater"],
    },
    {
      name: "Perseverance",
      who: "NASA",
      since: 2021,
      note: ["kjører på bakken i Jezero-krateret", "drives on the ground in Jezero crater"],
    },
  ],
  Jupiter: [
    {
      name: "Juno",
      who: "NASA",
      since: 2016,
      note: [
        "fortsatt i arbeid i desember 2026; hvor lenge den får fortsette, er usikkert",
        "still at work in December 2026; how long it may go on is uncertain",
      ],
    },
  ],
};

/** Ended lately, by world. */
const ENDED: Record<string, readonly Ended[]> = {
  Mars: [
    {
      name: "Mars Odyssey",
      who: "NASA",
      years: "2001–2026",
      why: [
        "slått av 7. desember 2026, nesten tom for drivstoff; den lengstlevende sonden ved en annen planet",
        "switched off on 7 December 2026, almost out of fuel; the longest-serving spacecraft at another planet",
      ],
    },
    {
      name: "MAVEN",
      who: "NASA",
      years: "2014–2025",
      why: [
        "mistet kontakten 6. desember 2025 da den begynte å spinne; NASA ga den opp i 2026",
        "lost on 6 December 2025 when it began to spin; NASA gave it up in 2026",
      ],
    },
  ],
};

/** The worlds with something in orbit, in order out from the Sun, for the overview. */
const WORLDS = ["Mercury", "Moon", "Mars", "Jupiter"];

interface Happening {
  /** YYYY-MM-DD, or YYYY-MM when only the month is known. */
  date: string;
  /** The spacecraft's name in the trajectory data, if it is there. */
  craft?: string;
  text: Two;
}
/** What has just happened and what comes next. */
export const CALENDAR: readonly Happening[] = [
  {
    date: "2026-11",
    text: [
      "Hera når asteroidene Didymos og Dimorphos, der NASAs DART traff i 2022",
      "Hera reaches the asteroids Didymos and Dimorphos, where NASA's DART struck in 2022",
    ],
  },
  { date: "2026-11-21", text: ["BepiColombo går i bane rundt Merkur", "BepiColombo enters orbit round Mercury"] }, // prettier-ignore
  {
    date: "2026-12-03",
    craft: "Europa Clipper",
    text: [
      "Europa Clipper suser forbi jorda, 3 228 km over bakken, og får fart mot Jupiter",
      "Europa Clipper swings past Earth, 3,228 km up, and gains speed towards Jupiter",
    ],
  },
  { date: "2026-12-07", text: ["Mars Odyssey slås av etter 25 år", "Mars Odyssey is switched off after 25 years"] }, // prettier-ignore
  {
    date: "2026-12-10",
    text: ["BepiColombo deler seg i MPO og Mio", "BepiColombo splits into MPO and Mio"],
  },
  {
    date: "2027-04",
    text: ["Målingene ved Merkur begynner", "Science at Mercury begins"],
  },
  {
    date: "2027-08-12",
    craft: "Lucy",
    text: [
      "Lucy flyr forbi den første trojaneren, Eurybates, og månen dens Queta",
      "Lucy flies past its first trojan, Eurybates, and its moon Queta",
    ],
  },
  {
    date: "2029-01",
    craft: "JUICE",
    text: ["JUICE flyr forbi jorda for siste gang", "JUICE flies past Earth for the last time"],
  },
  {
    date: "2029-08",
    craft: "Psyche",
    text: ["Psyche når metallasteroiden Psyche", "Psyche reaches the metal asteroid Psyche"],
  },
  {
    date: "2030-04",
    craft: "Europa Clipper",
    text: ["Europa Clipper går i bane rundt Jupiter", "Europa Clipper enters orbit round Jupiter"],
  },
  {
    date: "2031-07",
    craft: "JUICE",
    text: ["JUICE går i bane rundt Jupiter", "JUICE enters orbit round Jupiter"],
  },
  {
    date: "2033-03",
    craft: "Lucy",
    text: [
      "Lucy flyr forbi tvillingtrojanerne Patroclus og Menoetius",
      "Lucy flies past the twin trojans Patroclus and Menoetius",
    ],
  },
];

/** A calendar date as a time: the middle of the month when only the month is known. */
export function happeningMs(date: string): number {
  return Date.parse(date.length === 7 ? `${date}-15T12:00:00Z` : `${date}T12:00:00Z`);
}

function dateText(date: string): string {
  const opts: Intl.DateTimeFormatOptions =
    date.length === 7
      ? { month: "long", year: "numeric", timeZone: "UTC" }
      : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };
  return new Date(happeningMs(date)).toLocaleDateString(LOCALE, opts);
}

const kicker = (t: string) => `<div class="kicker" style="margin-top:14px">${t}</div>`;
const checked = () => `<p class="note">${tr("Sjekket", "Checked")} ${dateText(CHECKED)}.</p>`;

const row = (o: Orbiter) =>
  `<li><span><b>${esc(o.name)}</b> · ${esc(o.who)}, ${o.since}</span>${o.note ? `<small>${tr(...o.note)}</small>` : ""}</li>`;

/** «I bane nå» for one world (English name), or "". */
export function orbitersHtml(world: string, named: (n: string) => string): string {
  const now = ORBITERS[world];
  if (!now) return "";
  const ended = ENDED[world] ?? [];
  return `${kicker(`${tr("Romsonder ved", "Spacecraft at")} ${esc(named(world))} ${tr("nå", "now")}`)}
    <ul class="orbiters">${now.map(row).join("")}</ul>
    ${
      ended.length
        ? `<p class="muted small">${tr("Avsluttet nylig:", "Ended lately:")}</p><ul class="orbiters ended">${ended
            .map(
              (e) =>
                `<li><span><b>${esc(e.name)}</b> · ${esc(e.who)}, ${e.years}</span><small>${tr(...e.why)}</small></li>`,
            )
            .join("")}</ul>`
        : ""
    }${checked()}`;
}

/** The overview: every world with something there now. */
export function whereHtml(named: (n: string) => string): string {
  return `${kicker(tr("Hvem er hvor nå", "Who is where now"))}
    <ul class="orbiters">${WORLDS.map(
      (w) =>
        `<li><span><b>${esc(named(w))}</b></span><small>${ORBITERS[w].map((o) => esc(o.name)).join(", ")}</small></li>`,
    ).join("")}
    <li><span><b>${tr("Asteroiden Didymos", "The asteroid Didymos")}</b></span><small>Hera (ESA), ${tr("fra november 2026", "since November 2026")}</small></li>
    <li><span><b>${tr("Rundt sola", "Round the Sun")}</b></span><small>Parker Solar Probe, Solar Orbiter ${tr("og sondene på vei", "and the craft on their way")}</small></li></ul>
    ${checked()}`;
}

/** The calendar: the last three months and what comes next. `craftIndex` finds a spacecraft
    in the trajectory data by name, or -1. */
export function calendarHtml(nowMs: number, craftIndex: (name: string) => number): string {
  const since = nowMs - 92 * 864e5;
  const rows = CALENDAR.filter((h) => happeningMs(h.date) >= since).map((h) => {
    const ms = happeningMs(h.date);
    const k = h.craft ? craftIndex(h.craft) : -1;
    return `<li${ms < nowMs ? ' class="past"' : ""}><button type="button" data-act="calgo" data-ms="${ms}" data-k="${k}"><span>${tr(...h.text)}</span><small>${dateText(h.date)}</small></button></li>`;
  });
  return `${kicker(tr("Kalenderen", "The calendar"))}
    <p class="muted small">${tr(
      "Det som nettopp har skjedd, og det som kommer. Trykk for å spole dit og følge sonden.",
      "What has just happened, and what comes next. Tap to wind the clock there and follow the craft.",
    )}</p>
    <ul class="list calendar">${rows.join("")}</ul>${checked()}`;
}

const AU_KM = 149597870.7;
type At = (jd: number) => readonly number[];

/** The closest passes to the Sun along a path between two Julian days: when, how close (AU)
    and how fast (km/s). Found every `step` days and then refined. */
export function perihelia(
  at: At,
  from: number,
  to: number,
  step = 0.5,
): { jd: number; r: number; speed: number }[] {
  const r = (t: number) => Math.hypot(...at(t));
  const out: { jd: number; r: number; speed: number }[] = [];
  let a = r(from);
  let b = r(from + step);
  for (let t = from + 2 * step; t <= to; t += step) {
    const c = r(t);
    if (b < a && b <= c) {
      let lo = t - 2 * step;
      let hi = t;
      for (let i = 0; i < 40; i++) {
        const m1 = lo + (hi - lo) / 3;
        const m2 = hi - (hi - lo) / 3;
        if (r(m1) < r(m2)) hi = m2;
        else lo = m1;
      }
      const jd = (lo + hi) / 2;
      const p = at(jd - 0.005);
      const q = at(jd + 0.005);
      const v = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 0.01;
      out.push({ jd, r: r(jd), speed: (v * AU_KM) / 86400 });
    }
    [a, b] = [b, c];
  }
  return out;
}

const dayFmt = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const nfm = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const msOf = (jd: number) => (jd - 2440587.5) * 86400000;

/** «Neste stup mot sola» for a craft that dives at the Sun, from its next passes. */
export function diveHtml(passes: readonly { jd: number; r: number; speed: number }[]): string {
  if (!passes.length) return "";
  const [next, ...rest] = passes;
  return `<div class="kicker" style="margin-top:14px">${tr("Neste stup mot sola", "Next dive at the Sun")}</div>
    <p>${tr(
      `<b>${dayFmt.format(msOf(next.jd))}</b>: omtrent ${nfm.format((next.r * AU_KM) / 1e6)} millioner km fra sola, i ${nf0.format(next.speed)} km/s (${nf0.format(next.speed * 3600)} km/t). Sola ser ${nf0.format(1 / next.r)} ganger så bred ut som hjemme.`,
      `<b>${dayFmt.format(msOf(next.jd))}</b>: about ${nfm.format((next.r * AU_KM) / 1e6)} million km from the Sun, at ${nf0.format(next.speed)} km/s (${nf0.format(next.speed * 3600)} km/h). The Sun looks ${nf0.format(1 / next.r)} times as wide as at home.`,
    )}</p>
    ${
      rest.length
        ? `<p class="muted">${tr("Deretter", "Then")}: ${rest
            .slice(0, 3)
            .map((p) => dayFmt.format(msOf(p.jd)))
            .join(" · ")}</p>`
        : ""
    }`;
}

/** Apophis on Friday 13 April 2029: a note on how close that is, counting down. */
export function apophisNote(nowMs: number): string {
  const when = Date.UTC(2029, 3, 13, 21, 46);
  const days = Math.ceil((when - nowMs) / 86400000);
  if (days < -2) return "";
  return `<p class="note">${tr(
    `${days > 0 ? `Om ${nf0.format(days)} dager, fredag` : "Fredag"} 13. april 2029, suser Apophis forbi 31 600 km over bakken: nærmere enn de geostasjonære satellittene (35 786 km). Den blir synlig uten kikkert fra Europa og Afrika, en lysprikk som flytter seg over himmelen på noen timer. Et så stort steinlegeme så nær skjer omtrent hvert tusende år.`,
    `${days > 0 ? `In ${nf0.format(days)} days, on Friday` : "On Friday"} 13 April 2029, Apophis sweeps past 31,600 km above the ground: closer than the geostationary satellites (35,786 km). It will be visible without binoculars from Europe and Africa, a point of light crossing the sky in a few hours. A rock this big passes this close about once in a thousand years.`,
  )}</p>`;
}
