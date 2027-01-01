/* ORBIT, theme: time, the tabs «The calendar» and «The clocks»: the calendar that drifted, the
   day getting longer, the leap seconds, how clocks got better, and the clock on a mountain that
   runs faster. */

import type { Card } from "../shared/card-page.ts";
import { LOCALE, cite, tr } from "../shared/language.ts";
import { drawLabel } from "../theories/plot.ts";
import {
  clockGain,
  DAY_LENGTHS,
  dayHoursAgo,
  daysPerYear,
  julianBehind,
  julianEquinox,
} from "./physics.ts";

const YEAR = new Date().getFullYear();
const one = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const three = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });

function output(article: HTMLElement, html: string): void {
  const out = article.querySelector<HTMLElement>("[data-out]");
  if (out) out.innerHTML = html;
}

function pressOne(article: HTMLElement, attribute: string, value: string): void {
  for (const b of article.querySelectorAll<HTMLButtonElement>(`[${attribute}]`))
    b.setAttribute("aria-pressed", String(b.getAttribute(attribute) === value));
}

const yearText = (year: number): string =>
  year < 0 ? tr(`${-year} f.Kr.`, `${-year} BC`) : tr(`år ${year}`, `AD ${year}`);

// ── The calendar that drifted ────────────────────────────────────────────────────────────────

const MOMENTS: readonly (readonly [year: number, no: string, en: string])[] = [
  [
    325,
    "Kirkemøtet i Nikea: påsken skal regnes fra vårjevndøgn, som da falt 21. mars.",
    "The Council of Nicaea: Easter is to be counted from the spring equinox, which then fell on 21 March.",
  ],
  [
    1582,
    "Pave Gregor 13. fjerner ti dager: etter 4. oktober kom 15. oktober. Av hundreårene skal bare de som går opp i 400 være skuddår.",
    "Pope Gregory XIII removes ten days: 4 October was followed by 15 October. Of the century years, only those divisible by 400 stay leap years.",
  ],
  [
    1700,
    "Danmark-Norge bytter: etter 18. februar kom 1. mars. Elleve dager forsvant.",
    "Denmark–Norway switches: 18 February was followed by 1 March. Eleven days vanished.",
  ],
  [
    1712,
    "Sverige prøvde å bytte sakte, rotet det til, gikk tilbake og la inn en 30. februar i 1712.",
    "Sweden tried to switch slowly, muddled it, went back and added a 30 February in 1712.",
  ],
  [
    1918,
    "Russland bytter. Oktoberrevolusjonen i 1917 skjedde i november etter vår kalender.",
    "Russia switches. The October Revolution of 1917 happened in November by our calendar.",
  ],
  [
    YEAR,
    "Flere ortodokse kirker følger fortsatt den julianske kalenderen: deres 25. desember er vår 7. januar.",
    "Several Orthodox churches still follow the Julian calendar: their 25 December is our 7 January.",
  ],
];

let calendarYear = YEAR;

/** The Gregorian date in March of the spring equinox: it drifts a day in about 3 200 years. */
const gregorian = (year: number): number => 20.6 - (year - 2000) / 3226;

function calendarText(): string {
  const behind = julianBehind(calendarYear);
  const equinox = julianEquinox(calendarYear);
  const moment = MOMENTS.find(([y]) => y === calendarYear);
  const julian =
    equinox >= 1
      ? tr(`${Math.round(equinox)}. mars`, `${Math.round(equinox)} March`)
      : tr(`${Math.round(28 + equinox)}. februar`, `${Math.round(28 + equinox)} February`);
  const gap =
    behind > 0
      ? tr(
          `Den julianske kalenderen er ${behind} dager bak vår, og har vårjevndøgn rundt ${julian}.`,
          `The Julian calendar is ${behind} days behind ours, and has the spring equinox around ${julian}.`,
        )
      : tr(
          "De to kalenderne viser nesten samme dato.",
          "The two calendars show almost the same date.",
        );
  return `<b>${yearText(calendarYear)}</b>: ${gap}${moment ? ` ${tr(moment[1], moment[2])}` : ""}`;
}

const calendarCard: Card = {
  id: "calendar",
  group: "calendar",
  kind: "computed",
  title: tr("Kalenderen som gikk feil", "The calendar that drifted"),
  status: tr(
    "Et år er 365,2422 døgn, og elleve minutter ble til elleve dager",
    "A year is 365.2422 days, and eleven minutes became eleven days",
  ),
  text: tr(
    "Julius Cæsar innførte et år på 365¼ døgn i 45 f.Kr., med skuddår hvert fjerde år. Det er elleve minutter for langt, og det blir ett døgn for mye hvert 128. år. I 1582 hadde vårjevndøgn krøpet ti dager fram i kalenderen. Den gregorianske kalenderen tar bort tre skuddår hvert 400. år; den bommer bare med ett døgn på rundt 3 200 år. Landene byttet da det passet dem, noen først 340 år senere.",
    "Julius Caesar brought in a year of 365¼ days in 45 BC, with a leap year every fourth year. That is eleven minutes too long, and it adds up to one day too many every 128 years. By 1582 the spring equinox had crept ten days forward in the calendar. The Gregorian calendar drops three leap years every 400 years; it is off by only one day in about 3,200 years. Countries switched when it suited them, some 340 years later.",
  ),
  note: tr(
    "Datoen for vårjevndøgn er regnet jevnt; i virkeligheten hopper den en dag fram og tilbake med skuddårene.",
    "The date of the spring equinox is worked out smoothly; in reality it jumps a day back and forth with the leap years.",
  ),
  draw(ctx, w, h) {
    const left = 44;
    const right = w - 16;
    const top = 40;
    const bottom = h - 34;
    const x = (year: number) => left + (year / 4000) * (right - left);
    // Days in March: from 10 February (−18) to 31 March.
    const y = (day: number) => bottom - ((day + 18) / 49) * (bottom - top);
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.strokeStyle = "rgba(148,180,220,0.18)";
    ctx.fillStyle = "#7f93a8";
    ctx.lineWidth = 1;
    for (const [day, label] of [
      [-10, tr("18. feb", "18 Feb")],
      [1, tr("1. mar", "1 Mar")],
      [21, tr("21. mar", "21 Mar")],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(left, y(day));
      ctx.lineTo(right, y(day));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(label, left - 4, y(day) + 3);
    }
    ctx.textAlign = "center";
    for (const year of [0, 1000, 2000, 3000, 4000])
      ctx.fillText(String(year), x(year), bottom + 14);
    // The Julian equinox, and the Gregorian one (dashed before 1582, when it did not exist).
    ctx.strokeStyle = "#f87171";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x(0), y(julianEquinox(0)));
    ctx.lineTo(x(4000), y(julianEquinox(4000)));
    ctx.stroke();
    ctx.strokeStyle = "#4ade80";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x(0), y(gregorian(0)));
    ctx.lineTo(x(1582), y(gregorian(1582)));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x(1582), y(gregorian(1582)));
    ctx.lineTo(x(4000), y(gregorian(4000)));
    ctx.stroke();
    drawLabel(
      ctx,
      x(3950),
      y(gregorian(4000)) - 8,
      tr("gregoriansk", "Gregorian"),
      "#4ade80",
      "right",
    );
    drawLabel(
      ctx,
      x(3950),
      y(julianEquinox(3950)) - 8,
      tr("juliansk", "Julian"),
      "#f87171",
      "right",
    );
    const cx = x(Math.max(0, Math.min(4000, calendarYear)));
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, top);
    ctx.lineTo(cx, bottom);
    ctx.stroke();
    drawLabel(
      ctx,
      14,
      24,
      tr("Vårjevndøgn i kalenderen", "The spring equinox in the calendar"),
      "#e2e8f0",
    );
  },
  controls: () => `<label class="roche-slider">${tr("År", "Year")}
    <input type="range" min="0" max="4000" step="1" value="${calendarYear}" data-calyear
      aria-valuetext="${yearText(calendarYear)}"></label>
    <div class="seg" role="group" aria-label="${tr("Hopp til", "Jump to")}">${MOMENTS.map(
      ([year]) =>
        `<button type="button" data-moment="${year}">${year === YEAR ? tr("I dag", "Today") : year}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${calendarText()}</p>`,
  act(el, article) {
    const slider = article.querySelector<HTMLInputElement>("[data-calyear]");
    if (el.dataset.moment) {
      calendarYear = Number(el.dataset.moment);
      if (slider) slider.value = String(calendarYear);
      pressOne(article, "data-moment", el.dataset.moment);
    } else if (el === slider) {
      calendarYear = Number(slider.value);
      pressOne(article, "data-moment", "");
    } else return;
    slider?.setAttribute("aria-valuetext", yearText(calendarYear));
    output(article, calendarText());
  },
};

// ── The day getting longer ───────────────────────────────────────────────────────────────────

const ERAS: readonly (readonly [myr: number, no: string, en: string])[] = [
  [0, "i dag", "today"],
  [66, "da dinosaurene døde ut", "when the dinosaurs died out"],
  [380, "da de første fiskene krøp på land", "when the first fish crawled onto land"],
  [540, "da dyr med skall dukket opp", "when animals with shells appeared"],
  [
    650,
    "da jorda var dekket av is, «snøballjorda»",
    "when the Earth was covered in ice, “Snowball Earth”",
  ],
  [1400, "da alt liv var encellet", "when all life was single-celled"],
];

let ago = 66;

function slowingText(): string {
  const hours = dayHoursAgo(ago);
  const era = ERAS.reduce((best, e) => (Math.abs(e[0] - ago) < Math.abs(best[0] - ago) ? e : best));
  const near = Math.abs(era[0] - ago) < 40 ? `, ${tr(era[1], era[2])}` : "";
  const when =
    ago === 0
      ? tr("I dag", "Today")
      : tr(`For ${ago} millioner år siden${near}`, `${ago} million years ago${near}`);
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${when}: ${tr("døgnet var", "the day was")} <b>${h} ${tr("t", "h")} ${m} min</b>, ${tr("og året hadde", "and the year had")} ${Math.round(daysPerYear(hours))} ${tr("døgn.", "days.")}`;
}

const slowingCard: Card = {
  id: "slowing",
  group: "calendar",
  kind: "measured",
  title: tr("Jorda bremser", "The Earth is slowing down"),
  status: tr(
    "Døgnet blir 1,8 millisekunder lengre hvert hundreår",
    "The day gets 1.8 milliseconds longer every century",
  ),
  text: tr(
    "Månen drar opp tidevann, og tidevannet bremser jorda, som en hånd på en snurrebass. Energien går til Månen, som flytter seg 3,8 cm lenger unna hvert år; det måles med laser mot speilene Apollo satte igjen. Fortiden har skrevet det ned selv: koraller fra devon har 400 daglige vekstringer mellom hver årsring, og en skjellfossil fra tiden da dinosaurene levde, har 372.",
    "The Moon raises tides, and the tides brake the Earth, like a hand on a spinning top. The energy goes to the Moon, which moves 3.8 cm further away each year; that is measured with lasers against the mirrors Apollo left behind. The past has written it down itself: corals from the Devonian have 400 daily growth rings between each year ring, and a fossil shell from the time of the dinosaurs has 372.",
  ),
  note: tr(
    "Punktene er målinger fra fossiler og lag i fjellet; mellom dem er linja rett. Dagens økning fra gamle formørkelser (Stephenson mfl. 2016).",
    "The points are measurements from fossils and layers in rock; between them the line is straight. Today's rate from ancient eclipses (Stephenson et al. 2016).",
  ),
  draw(ctx, w, h) {
    const left = 40;
    const right = w - 16;
    const top = 44;
    const bottom = h - 34;
    const x = (myr: number) => right - (myr / 1500) * (right - left);
    const y = (hours: number) => bottom - ((hours - 17.5) / 7) * (bottom - top);
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.strokeStyle = "rgba(148,180,220,0.18)";
    ctx.fillStyle = "#7f93a8";
    ctx.lineWidth = 1;
    for (const hrs of [18, 20, 22, 24]) {
      ctx.beginPath();
      ctx.moveTo(left, y(hrs));
      ctx.lineTo(right, y(hrs));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(`${hrs} ${tr("t", "h")}`, left - 4, y(hrs) + 3);
    }
    ctx.textAlign = "center";
    for (const myr of [0, 500, 1000, 1500])
      ctx.fillText(
        myr ? tr(`${myr} mill. år`, `${myr} Myr`) : tr("nå", "now"),
        x(myr),
        bottom + 14,
      );
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    DAY_LENGTHS.forEach(([myr, hours], k) =>
      k ? ctx.lineTo(x(myr), y(hours)) : ctx.moveTo(x(myr), y(hours)),
    );
    ctx.stroke();
    for (const [myr, hours, source] of DAY_LENGTHS) {
      ctx.fillStyle = "#fde68a";
      ctx.beginPath();
      ctx.arc(x(myr), y(hours), 4, 0, Math.PI * 2);
      ctx.fill();
      if (source) {
        // Alternate above and below so the close ones do not collide.
        ctx.fillStyle = "#94a3b8";
        ctx.textAlign = myr > 1000 ? "left" : myr < 100 ? "right" : "center";
        const above = myr === 400 || myr === 70;
        ctx.fillText(cite(source), x(myr) + (myr > 1000 ? -4 : 0), y(hours) + (above ? -10 : 18));
      }
    }
    const px = x(ago);
    const py = y(dayHoursAgo(ago));
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.stroke();
    drawLabel(ctx, 14, 24, tr("Lengden på døgnet", "The length of the day"), "#e2e8f0");
  },
  controls: () => `<label class="roche-slider">${tr("Millioner år siden", "Millions of years ago")}
    <input type="range" min="0" max="1400" step="1" value="${ago}" data-ago
      aria-valuetext="${ago} ${tr("millioner år siden", "million years ago")}"></label>
    <p class="note" aria-live="polite" data-out>${slowingText()}</p>`,
  act(el, article) {
    if (!el.matches("[data-ago]")) return;
    ago = Number((el as HTMLInputElement).value);
    el.setAttribute("aria-valuetext", `${ago} ${tr("millioner år siden", "million years ago")}`);
    output(article, slowingText());
  },
};

// ── The leap seconds ─────────────────────────────────────────────────────────────────────────

/** The 27 leap seconds, each added at the end of this date (UTC). */
const LEAP_SECONDS = [
  "1972-06-30",
  "1972-12-31",
  "1973-12-31",
  "1974-12-31",
  "1975-12-31",
  "1976-12-31",
  "1977-12-31",
  "1978-12-31",
  "1979-12-31",
  "1981-06-30",
  "1982-06-30",
  "1983-06-30",
  "1985-06-30",
  "1987-12-31",
  "1989-12-31",
  "1990-12-31",
  "1992-06-30",
  "1993-06-30",
  "1994-06-30",
  "1995-12-31",
  "1997-06-30",
  "1998-12-31",
  "2005-12-31",
  "2008-12-31",
  "2012-06-30",
  "2015-06-30",
  "2016-12-31",
] as const;

const leapCard: Card = {
  id: "leap",
  group: "calendar",
  kind: "measured",
  title: tr("Skuddsekundene", "The leap seconds"),
  status: tr(
    "27 ganger siden 1972 har et minutt hatt 61 sekunder",
    "27 times since 1972 a minute has had 61 seconds",
  ),
  text: tr(
    "Siden 1967 er sekundet målt med atomer, ikke med jorda. Men jorda snurrer ujevnt, så klokkene og sola glir fra hverandre. Når forskjellen nærmer seg et sekund, legges et ekstra sekund til: 23:59:60. Det siste kom nyttårsaften 2016. Siden 2020 har jorda snurret litt fortere igjen, kanskje fordi kjernen endrer seg, og for første gang kan det trenges et sekund færre. Et minutt med 59 sekunder har aldri skjedd, og datasystemene frykter det. I 2022 ble det bestemt å slutte med skuddsekunder innen 2035.",
    "Since 1967 the second has been measured with atoms, not with the Earth. But the Earth spins unevenly, so the clocks and the Sun drift apart. When the difference nears a second, an extra second is added: 23:59:60. The last came on New Year's Eve 2016. Since 2020 the Earth has spun a little faster again, perhaps because the core is changing, and for the first time a second might have to be taken away. A minute of 59 seconds has never happened, and computer systems dread it. In 2022 it was decided to stop leap seconds by 2035.",
  ),
  note: tr(
    "Datoene fra IERS, som holder oversikt over jordas rotasjon. Atomtid (TAI) lå 10 sekunder foran i 1972; nå er den 37 foran.",
    "The dates from the IERS, which keeps track of the Earth's rotation. Atomic time (TAI) was 10 seconds ahead in 1972; now it is 37 ahead.",
  ),
  draw(ctx, w, h, t) {
    const left = 36;
    const right = w * 0.62;
    const top = 50;
    const bottom = h - 34;
    const x = (year: number) => left + ((year - 1970) / (YEAR + 1 - 1970)) * (right - left);
    const y = (s: number) => bottom - ((s - 8) / 31) * (bottom - top);
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#7f93a8";
    ctx.strokeStyle = "rgba(148,180,220,0.18)";
    ctx.lineWidth = 1;
    for (const s of [10, 20, 30, 37]) {
      ctx.beginPath();
      ctx.moveTo(left, y(s));
      ctx.lineTo(right, y(s));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(`${s} s`, left - 4, y(s) + 3);
    }
    ctx.textAlign = "center";
    for (const year of [1980, 2000, 2020]) ctx.fillText(String(year), x(year), bottom + 14);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    let s = 10;
    ctx.moveTo(x(1972), y(s));
    for (const date of LEAP_SECONDS) {
      const [yy, mm] = date.split("-").map(Number);
      const at = yy + (mm === 6 ? 0.5 : 1);
      ctx.lineTo(x(at), y(s));
      s += 1;
      ctx.lineTo(x(at), y(s));
    }
    ctx.lineTo(x(YEAR + 1), y(s));
    ctx.stroke();
    drawLabel(
      ctx,
      14,
      24,
      tr("Atomtid foran jordtid", "Atomic time ahead of Earth time"),
      "#e2e8f0",
    );
    // The clock at the end of 2016, round and round.
    const steps = ["23:59:58", "23:59:59", "23:59:60", "00:00:00"];
    const k = Math.floor(t) % steps.length;
    const cx = (right + w) / 2 + 6;
    ctx.font = "600 22px JetBrains Mono, ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = k === 2 ? "#fde68a" : "#e2e8f0";
    ctx.fillText(steps[k], cx, h / 2);
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(tr("31.12.2016, UTC", "31 Dec 2016, UTC"), cx, h / 2 + 22);
  },
  controls:
    () => `<details class="th-more"><summary>${tr("Alle de 27 datoene", "All 27 dates")}</summary>
    <p class="note">${LEAP_SECONDS.map((d) =>
      new Date(`${d}T12:00:00Z`).toLocaleDateString(LOCALE, {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }),
    ).join(" · ")}</p></details>`,
};

// ── From sundial to atomic clock ─────────────────────────────────────────────────────────────

const CLOCKS: readonly (readonly [
  key: string,
  year: number,
  secondsPerDay: number,
  no: string,
  en: string,
  storyNo: string,
  storyEn: string,
])[] = [
  [
    "water",
    -250,
    900,
    "Vannur",
    "Water clock",
    "Ktesibios i Alexandria lot vann dryppe jevnt, rundt 250 f.Kr. Et kvarter feil om dagen var bra.",
    "Ctesibius of Alexandria let water drip evenly, around 250 BC. A quarter of an hour off a day was good.",
  ],
  [
    "tower",
    1300,
    900,
    "Tårnur",
    "Tower clock",
    "De første mekaniske urene i kirketårn hadde ikke engang minuttviser.",
    "The first mechanical clocks in church towers did not even have minute hands.",
  ],
  [
    "pendulum",
    1656,
    10,
    "Pendelur",
    "Pendulum clock",
    "Christiaan Huygens brukte en pendel, som svinger like fort uansett hvor langt den svinger ut. Plutselig var urene hundre ganger bedre.",
    "Christiaan Huygens used a pendulum, which swings at the same pace however far it swings. Suddenly clocks were a hundred times better.",
  ],
  [
    "h4",
    1761,
    0.06,
    "Harrisons H4",
    "Harrison's H4",
    "John Harrisons lommeur for skip gikk bare 5 sekunder feil på 81 døgn over Atlanterhavet, og løste problemet med å finne lengdegraden til sjøs.",
    "John Harrison's sea watch was only 5 seconds off in 81 days across the Atlantic, and solved the problem of finding longitude at sea.",
  ],
  [
    "quartz",
    1969,
    0.5,
    "Kvartsur",
    "Quartz watch",
    "En krystall av kvarts som svinger 32 768 ganger i sekundet. Det første armbåndsuret kom i 1969; det i mobilen din stilles etter atomur over nettet.",
    "A quartz crystal that vibrates 32,768 times a second. The first wristwatch came in 1969; the one in your phone is set by atomic clocks over the network.",
  ],
  [
    "caesium",
    1955,
    8.6e-6,
    "Det første atomuret",
    "The first atomic clock",
    "Louis Essen og Jack Parry telte svingningene i cesiumatomer: rundt ett sekund feil på 300 år. I 1967 ble sekundet definert som 9 192 631 770 slike svingninger.",
    "Louis Essen and Jack Parry counted the vibrations of caesium atoms: about one second off in 300 years. In 1967 the second was defined as 9,192,631,770 such vibrations.",
  ],
  [
    "fountain",
    1999,
    1.5e-10,
    "Cesiumfontene",
    "Caesium fountain",
    "Atomene kastes opp og faller ned igjen i en sky kjølt nesten til det absolutte nullpunktet: ett sekund på 20 millioner år.",
    "The atoms are tossed up and fall back in a cloud cooled almost to absolute zero: one second in 20 million years.",
  ],
  [
    "optical",
    2015,
    1.8e-13,
    "Optisk atomur",
    "Optical atomic clock",
    "Strontiumatomer fanget i laserlys, som svinger 50 000 ganger fortere enn cesium: ett sekund på 15 milliarder år, lenger enn universet har eksistert.",
    "Strontium atoms trapped in laser light, vibrating 50,000 times faster than caesium: one second in 15 billion years, longer than the universe has existed.",
  ],
];

let chosenClock = "h4";

function clocksText(): string {
  const c = CLOCKS.find(([key]) => key === chosenClock) ?? CLOCKS[0];
  return `<b>${tr(c[3], c[4])} (${yearText(c[1])})</b>: ${tr(c[5], c[6])}`;
}

const clocksCard: Card = {
  id: "clocks",
  group: "clocks",
  kind: "measured",
  title: tr("Fra vannur til atomur", "From water clock to atomic clock"),
  status: tr(
    "Urene har blitt hundre milliarder milliarder ganger bedre",
    "Clocks have got a hundred billion billion times better",
  ),
  text: tr(
    "I tusenvis av år gikk urene et kvarter feil om dagen. Pendelen gjorde dem hundre ganger bedre, Harrison gjorde dem gode nok til å navigere etter, og atomurene gjør dem så nøyaktige at de merker om du løfter dem én centimeter. Se kortet ved siden av.",
    "For thousands of years clocks were a quarter of an hour off a day. The pendulum made them a hundred times better, Harrison made them good enough to navigate by, and atomic clocks make them so exact that they notice if you lift them one centimetre. See the next card.",
  ),
  note: tr(
    "Hvor mye hvert ur går feil på et døgn, logaritmisk. Tallene for de eldste urene er grove anslag.",
    "How much each clock is off in a day, on a log scale. The numbers for the oldest clocks are rough estimates.",
  ),
  draw(ctx, w, h) {
    const left = 52;
    const right = w - 20;
    const top = 44;
    const bottom = h - 34;
    const x = (year: number) => left + ((year + 400) / 2500) * (right - left);
    const y = (spd: number) => top + ((3 - Math.log10(spd)) / 17) * (bottom - top);
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.strokeStyle = "rgba(148,180,220,0.18)";
    ctx.fillStyle = "#7f93a8";
    ctx.lineWidth = 1;
    for (const [spd, label] of [
      [1000, "15 min"],
      [1, "1 s"],
      [1e-6, "1 µs"],
      [1e-9, "1 ns"],
      [1e-12, "1 ps"],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(left, y(spd));
      ctx.lineTo(right, y(spd));
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(label, left - 4, y(spd) + 3);
    }
    ctx.textAlign = "center";
    for (const year of [0, 1000, 2000]) ctx.fillText(String(year), x(year), bottom + 14);
    for (const c of CLOCKS) {
      const chosen = c[0] === chosenClock;
      ctx.fillStyle = chosen ? "#fde68a" : "#7dd3fc";
      ctx.beginPath();
      ctx.arc(x(c[1]), y(c[2]), chosen ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = chosen ? "#fde68a" : "#94a3b8";
      ctx.textAlign = c[1] > 1900 ? "right" : "left";
      ctx.fillText(tr(c[3], c[4]), x(c[1]) + (c[1] > 1900 ? -9 : 9), y(c[2]) + 3);
    }
    drawLabel(ctx, 14, 24, tr("Feil per døgn", "Off per day"), "#e2e8f0");
  },
  controls: () => `<div class="seg" role="group" aria-label="${tr("Ur", "Clock")}">${CLOCKS.map(
    ([key, , , no, en]) =>
      `<button type="button" data-clock="${key}" aria-pressed="${key === chosenClock}">${tr(no, en)}</button>`,
  ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${clocksText()}</p>`,
  act(el, article) {
    if (!el.dataset.clock) return;
    chosenClock = el.dataset.clock;
    pressOne(article, "data-clock", chosenClock);
    output(article, clocksText());
  },
};

// ── Time and height ──────────────────────────────────────────────────────────────────────────

const HEIGHTS: readonly (readonly [
  key: string,
  metres: number,
  orbiting: boolean,
  no: string,
  en: string,
])[] = [
  ["table", 1, false, "Et bord, 1 m", "A table, 1 m"],
  ["galdhopiggen", 2469, false, "Galdhøpiggen", "Galdhøpiggen"],
  ["everest", 8849, false, "Mount Everest", "Mount Everest"],
  ["iss", 408_000, true, "Romstasjonen", "The space station"],
  ["gps", 20_200_000, true, "GPS", "GPS"],
];

let height = HEIGHTS[1];
let elapsed = 0;

/** A tiny time as ns, µs or ms. */
function tiny(seconds: number): string {
  const a = Math.abs(seconds);
  const sign = seconds < 0 ? "−" : "+";
  if (a < 1e-6) return `${sign}${three.format(a * 1e9)} ns`;
  if (a < 1e-3) return `${sign}${three.format(a * 1e6)} µs`;
  return `${sign}${three.format(a * 1e3)} ms`;
}

function heightText(): string {
  const gain = clockGain(height[1], height[2]);
  const day = tiny(gain * 86_400);
  const life = tiny(gain * 80 * 365.25 * 86_400);
  const faster = gain > 0 ? tr("fortere", "faster") : tr("saktere", "slower");
  const orbit = height[2]
    ? tr(
        " Her trekker farten i banen fra: klokker i fart går saktere.",
        " Here the speed in orbit counts against it: moving clocks run slow.",
      )
    : "";
  return `<b>${tr(height[3], height[4])}</b>: ${tr("klokka går", "the clock runs")} ${faster} ${tr("enn ved havet", "than at sea level")}, ${day} ${tr("i døgnet og", "a day and")} ${life} ${tr("på et liv på 80 år.", "in a life of 80 years.")}${orbit}`;
}

const heightCard: Card = {
  id: "height",
  group: "clocks",
  kind: "computed",
  title: tr("Klokka på Galdhøpiggen går fortere", "The clock on Galdhøpiggen runs faster"),
  status: tr(
    "Tiden går fortere jo lenger fra jorda du er",
    "Time runs faster the further from the Earth you are",
  ),
  text: tr(
    "Einstein sa at tyngden bremser tiden. På toppen av Galdhøpiggen går en klokke 23 milliarddels sekund fortere i døgnet enn ved havet. Det er for lite å kjenne, men atomurene måler det: i 2010 så forskere i Colorado forskjellen på to klokker med 33 cm i høyde, og i 2022 over én millimeter i samme sky av atomer. GPS må rette for det, ellers ville posisjonen drive over 11 km om dagen.",
    "Einstein said that gravity slows time. On top of Galdhøpiggen a clock runs 23 billionths of a second a day faster than at sea level. That is far too little to feel, but atomic clocks measure it: in 2010 researchers in Colorado saw the difference between two clocks 33 cm apart in height, and in 2022 over one millimetre within a single cloud of atoms. GPS has to correct for it, or the position would drift over 11 km a day.",
  ),
  note: tr(
    "Regnet med den generelle relativitetsteorien for en jord som er en kule, og for romstasjonen og GPS også med farten i banen. Telleren spoler ett år fram hvert sekund.",
    "Worked out with general relativity for a round Earth, and for the space station and GPS with the speed in orbit as well. The counter runs one year forward every second.",
  ),
  reset() {
    elapsed = 0;
  },
  draw(ctx, w, h, _t, dt) {
    elapsed += dt;
    const gain = clockGain(height[1], height[2]);
    const years = elapsed;
    const ahead = gain * years * 365.25 * 86_400;
    const baseY = h - 40;
    const topY = 70;
    // The ground and the two clocks.
    ctx.fillStyle = "rgba(34,197,94,0.15)";
    ctx.fillRect(0, baseY + 18, w, h - baseY - 18);
    const drawClock = (x: number, y: number, label: string) => {
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.stroke();
      const a = (elapsed * 2 * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.sin(a) * 14, y - Math.cos(a) * 14);
      ctx.stroke();
      drawLabel(ctx, x + 28, y + 4, label, "#cbd5e1");
    };
    drawClock(w * 0.2, baseY, tr("ved havet", "at sea level"));
    drawClock(w * 0.2, topY, tr(height[3], height[4]));
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(w * 0.2, topY + 22);
    ctx.lineTo(w * 0.2, baseY - 22);
    ctx.stroke();
    ctx.setLineDash([]);
    drawLabel(ctx, w - 16, topY + 4, `${tiny(ahead)}`, gain > 0 ? "#4ade80" : "#f87171", "right");
    drawLabel(
      ctx,
      w - 16,
      topY + 22,
      `${tr("etter", "after")} ${one.format(years)} ${tr("år", "years")}`,
      "#94a3b8",
      "right",
    );
    if (years > 80) elapsed = 0;
  },
  controls:
    () => `<div class="seg" role="group" aria-label="${tr("Høyde", "Height")}">${HEIGHTS.map(
      ([key, , , no, en]) =>
        `<button type="button" data-height="${key}" aria-pressed="${key === height[0]}">${tr(no, en)}</button>`,
    ).join("")}</div>
    <p class="note" aria-live="polite" data-out>${heightText()}</p>`,
  act(el, article) {
    if (!el.dataset.height) return;
    height = HEIGHTS.find(([key]) => key === el.dataset.height) ?? HEIGHTS[1];
    elapsed = 0;
    pressOne(article, "data-height", el.dataset.height);
    output(article, heightText());
  },
};

export const CALENDAR_CARDS: readonly Card[] = [calendarCard, slowingCard, leapCard];
export const CLOCK_CARDS: readonly Card[] = [clocksCard, heightCard];
