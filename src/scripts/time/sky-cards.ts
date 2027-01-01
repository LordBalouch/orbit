/* ORBIT, theme: time, the tab «The sky»: when the Sun is really highest where you are, why the
   stars rise four minutes earlier every night, and the pole star that changes over 25 772 years. */

import type { Card } from "../shared/card-page.ts";
import { LOCALE, tr } from "../shared/language.ts";
import { drawLabel } from "../theories/plot.ts";
import {
  dayOfYear,
  declination,
  ecliptic,
  equationOfTime,
  equinoxLongitude,
  fromPole,
  poleLongitude,
  solarNoon,
  summerTime,
} from "./physics.ts";

const YEAR = new Date().getFullYear();
const TODAY = Math.min(365, dayOfYear(new Date()));

function output(article: HTMLElement, html: string): void {
  const out = article.querySelector<HTMLElement>("[data-out]");
  if (out) out.innerHTML = html;
}

function pressOne(article: HTMLElement, attribute: string, value: string): void {
  for (const b of article.querySelectorAll<HTMLButtonElement>(`[${attribute}]`))
    b.setAttribute("aria-pressed", String(b.getAttribute(attribute) === value));
}

/** A day of this year as «15. januar». */
const dateText = (day: number): string =>
  new Date(Date.UTC(YEAR, 0, day)).toLocaleDateString(LOCALE, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

/** Minutes after midnight as «12:27». */
function clock(minutes: number): string {
  const m = Math.round(((minutes % 1440) + 1440) % 1440);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

// ── When is it really midday? ────────────────────────────────────────────────────────────────

const PLACES: readonly (readonly [key: string, name: string, longitude: number])[] = [
  ["bergen", "Bergen", 5.32],
  ["oslo", "Oslo", 10.75],
  ["trondheim", "Trondheim", 10.4],
  ["bodo", "Bodø", 14.4],
  ["tromso", "Tromsø", 18.96],
  ["vardo", "Vardø", 31.11],
];

let place: readonly [string, string, number] = PLACES[1];
let noonDay = TODAY;

function noonText(): string {
  const summer = summerTime(YEAR, noonDay);
  const noon = solarNoon(place[2], noonDay, summer);
  const eot = equationOfTime(noonDay);
  const offset = 4 * (15 - place[2]);
  const orbit =
    Math.abs(eot) < 0.5
      ? tr("Banen gjør nesten ingenting denne dagen.", "The orbit does almost nothing this day.")
      : eot > 0
        ? tr(
            `Banen og helningen gjør sola ${Math.round(eot)} min tidlig denne dagen.`,
            `The orbit and the tilt make the Sun ${Math.round(eot)} min early this day.`,
          )
        : tr(
            `Banen og helningen gjør sola ${Math.round(-eot)} min sen denne dagen.`,
            `The orbit and the tilt make the Sun ${Math.round(-eot)} min late this day.`,
          );
  const where =
    offset > 0
      ? tr(
          `${place[1]} ligger vest for 15° øst, som norsk tid følger, og det gir ${Math.round(offset)} min senere.`,
          `${place[1]} lies west of 15° east, which Norwegian time follows, and that makes it ${Math.round(offset)} min later.`,
        )
      : tr(
          `${place[1]} ligger øst for 15° øst, som norsk tid følger, og det gir ${Math.round(-offset)} min tidligere.`,
          `${place[1]} lies east of 15° east, which Norwegian time follows, and that makes it ${Math.round(-offset)} min earlier.`,
        );
  const summerNote = summer
    ? tr(" Sommertid legger på en time.", " Summer time adds an hour.")
    : "";
  return `${tr("I", "In")} ${place[1]} ${tr("står sola høyest kl.", "the Sun is highest at")} <b>${clock(noon)}</b> ${tr("den", "on")} ${dateText(noonDay)}. ${where} ${orbit}${summerNote}`;
}

const noonCard: Card = {
  id: "noon",
  group: "sky",
  kind: "computed",
  title: tr("Når er det egentlig midt på dagen?", "When is it really midday?"),
  status: tr(
    "Sjelden klokka tolv, og aldri samme tid hele året",
    "Seldom at twelve, and never at the same time all year",
  ),
  text: tr(
    "Fram til 1895 hadde hver by i Norge sin egen tid, etter sola. Så fikk hele landet tiden ved 15° øst, som går gjennom Vesterålen. Om vinteren står sola derfor høyest mellom 12:20 og 12:55 i Bergen, og mellom 10:40 og 11:10 i Vardø. I tillegg går sola ikke jevnt: banen er en ellipse og jordaksen heller, så sola er opptil 16 minutter for tidlig i november og 14 for sen i februar. Figuren kalles et analemma: der står sola når klokka er tolv hver dag gjennom året.",
    "Until 1895 every town in Norway kept its own time, by the Sun. Then the whole country got the time at 15° east, which runs through Vesterålen. In winter the Sun is therefore highest between 12:20 and 12:55 in Bergen, and between 10:40 and 11:10 in Vardø. On top of that the Sun does not keep even time: the orbit is an ellipse and the axis is tilted, so the Sun is up to 16 minutes early in November and 14 late in February. The figure is called an analemma: where the Sun stands when the clock says noon, every day through the year.",
  ),
  note: tr(
    "Regnet med NOAAs formler for tidslikningen og solas deklinasjon, nøyaktige til et halvt minutt.",
    "Worked out with NOAA's formulas for the equation of time and the Sun's declination, good to half a minute.",
  ),
  draw(ctx, w, h) {
    const cx = w * 0.34;
    const cy = h / 2 + 6;
    const sx = (w * 0.2) / 17;
    const sy = (h * 0.38) / 24;
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 17 * sx, cy);
    ctx.lineTo(cx + 17 * sx, cy);
    ctx.moveTo(cx, cy - 25 * sy);
    ctx.lineTo(cx, cy + 25 * sy);
    ctx.stroke();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let d = 1; d <= 366; d++) {
      const x = cx + equationOfTime(d) * sx;
      const y = cy - declination(d) * sy;
      if (d === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    ctx.fillStyle = "#7f93a8";
    for (let m = 0; m < 12; m++) {
      const d = dayOfYear(new Date(Date.UTC(YEAR, m, 1)));
      const x = cx + equationOfTime(d) * sx;
      const y = cy - declination(d) * sy;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
      const name = new Date(Date.UTC(YEAR, m, 1)).toLocaleDateString(LOCALE, {
        month: "short",
        timeZone: "UTC",
      });
      ctx.textAlign = equationOfTime(d) > 0 ? "left" : "right";
      ctx.fillText(name, x + (equationOfTime(d) > 0 ? 6 : -6), y + 3);
    }
    const x = cx + equationOfTime(noonDay) * sx;
    const y = cy - declination(noonDay) * sy;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 12);
    glow.addColorStop(0, "#fff7d6");
    glow.addColorStop(1, "rgba(253,224,71,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = "#7f93a8";
    ctx.fillText(tr("← sen", "← late"), cx - 12 * sx, h - 10);
    ctx.fillText(tr("tidlig →", "early →"), cx + 12 * sx, h - 10);
    // The clock, right.
    const summer = summerTime(YEAR, noonDay);
    const noon = solarNoon(place[2], noonDay, summer);
    const kx = w * 0.82;
    const ky = h / 2;
    const r = Math.min(w * 0.13, h * 0.28);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(kx, ky, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(kx + Math.sin(a) * r * 0.85, ky - Math.cos(a) * r * 0.85);
      ctx.lineTo(kx + Math.sin(a) * r, ky - Math.cos(a) * r);
      ctx.stroke();
    }
    const hourA = (((noon / 60) % 12) / 12) * Math.PI * 2;
    const minA = ((noon % 60) / 60) * Math.PI * 2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + Math.sin(hourA) * r * 0.5, ky - Math.cos(hourA) * r * 0.5);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + Math.sin(minA) * r * 0.8, ky - Math.cos(minA) * r * 0.8);
    ctx.stroke();
    drawLabel(ctx, kx, ky + r + 20, clock(noon), "#fde68a", "center");
    drawLabel(ctx, 14, 24, `${place[1]}, ${dateText(noonDay)}`, "#e2e8f0");
  },
  controls: () => `<div class="seg" role="group" aria-label="${tr("Sted", "Place")}">${PLACES.map(
    ([key, name]) =>
      `<button type="button" data-place="${key}" aria-pressed="${key === place[0]}">${name}</button>`,
  ).join(
    "",
  )}<button type="button" data-place="here" aria-pressed="false">${tr("Der du er", "Where you are")}</button></div>
    <label class="roche-slider">${tr("Dag i året", "Day of the year")}
    <input type="range" min="1" max="365" step="1" value="${noonDay}" data-day
      aria-valuetext="${dateText(noonDay)}"></label>
    <p class="note" aria-live="polite" data-out>${noonText()}</p>`,
  act(el, article) {
    if (el.dataset.place === "here") {
      if (el.getAttribute("aria-pressed") === "true" || !navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        (p) => {
          place = ["here", tr("der du er", "where you are"), p.coords.longitude];
          pressOne(article, "data-place", "here");
          output(article, noonText());
        },
        () =>
          output(
            article,
            tr(
              "Fikk ikke vite hvor du er. Velg et sted i stedet.",
              "Could not find out where you are. Pick a place instead.",
            ),
          ),
      );
      return;
    }
    if (el.dataset.place) {
      place = PLACES.find(([key]) => key === el.dataset.place) ?? PLACES[1];
      pressOne(article, "data-place", el.dataset.place);
    } else if (el.matches("[data-day]")) {
      noonDay = Number((el as HTMLInputElement).value);
      el.setAttribute("aria-valuetext", dateText(noonDay));
    } else return;
    output(article, noonText());
  },
};

// ── The star day ─────────────────────────────────────────────────────────────────────────────

/** Orion is highest in the south at midnight, sun time, around 14 December (day 348). */
const ORION_MIDNIGHT_DAY = 348;
let skyDay = TODAY;

function orionText(): string {
  // 3 min 56 s earlier each day; Oslo lies 17 minutes of sun time west of 15° east.
  const solar = 1440 - (3 + 56 / 60) * (skyDay - ORION_MIDNIGHT_DAY);
  const clockTime = solar + 4 * (15 - 10.75) + (summerTime(YEAR, skyDay) ? 60 : 0);
  const m = ((clockTime % 1440) + 1440) % 1440;
  const daytime = m > 7 * 60 && m < 17 * 60;
  return `${tr("Den", "On")} ${dateText(skyDay)} ${tr("står Orion høyest i sør kl.", "Orion is highest in the south at")} <b>${clock(m)}</b> ${tr("i Oslo", "in Oslo")}${daytime ? tr(", midt på dagen, så den er ikke å se.", ", in the middle of the day, so it cannot be seen.") : "."}`;
}

const siderealCard: Card = {
  id: "sidereal",
  group: "sky",
  kind: "illustration",
  title: tr("Stjernedøgnet er fire minutter kortere", "The star day is four minutes shorter"),
  status: tr(
    "Jorda snurrer én gang på 23 timer, 56 minutter og 4 sekunder",
    "The Earth spins once in 23 hours, 56 minutes and 4 seconds",
  ),
  text: tr(
    "Mens jorda snurrer, flytter den seg også litt langs banen rundt sola, nesten en grad om dagen. Etter én runde peker du mot de samme stjernene igjen, men må snurre fire minutter til før sola er tilbake på samme sted. Derfor står stjernene opp fire minutter tidligere hver kveld, to timer tidligere hver måned, og vinterhimmelen er en sommerhimmel om et halvt år.",
    "While the Earth spins it also moves a little along its orbit round the Sun, almost a degree a day. After one turn you face the same stars again, but must spin four more minutes before the Sun is back in the same place. That is why the stars rise four minutes earlier every evening, two hours earlier every month, and the winter sky is a summer sky half a year later.",
  ),
  note: tr(
    "Vinkelen jorda flytter seg langs banen på et døgn er gjort 15 ganger større i tegningen.",
    "The angle the Earth moves along its orbit in a day is drawn 15 times larger.",
  ),
  draw(ctx, w, h, t) {
    const cx = w * 0.42;
    const cy = h / 2 + 10;
    const orbit = Math.min(w * 0.3, h * 0.36);
    // One day is 6 s; the Earth moves 15° along the drawn orbit in a day.
    const loop = 6;
    const f = (t % loop) / loop;
    const step = 15 * (Math.PI / 180);
    const a0 = -Math.PI / 2 - step / 2;
    const a = a0 + step * f;
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, orbit, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
    ctx.setLineDash([]);
    const sun = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
    sun.addColorStop(0, "#fff7d6");
    sun.addColorStop(1, "rgba(253,224,71,0)");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
    const ex = cx + Math.cos(a) * orbit;
    const ey = cy + Math.sin(a) * orbit;
    // The Earth turns 360° + 15° in one sun day, so the arrow points at the Sun at the start and
    // end of the loop, and at the same stars after 360°.
    const turn = (2 * Math.PI + step) * f;
    const start = Math.atan2(cy - (cy + Math.sin(a0) * orbit), cx - (cx + Math.cos(a0) * orbit));
    const dir = start + turn;
    ctx.fillStyle = "#3b82f6";
    ctx.beginPath();
    ctx.arc(ex, ey, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(dir) * 30, ey + Math.sin(dir) * 30);
    ctx.stroke();
    // The far stars: straight down the page from where the arrow began.
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(start) * 70, ey + Math.sin(start) * 70);
    ctx.stroke();
    ctx.setLineDash([]);
    const starDay = (2 * Math.PI) / (2 * Math.PI + step);
    const label =
      f < 0.08
        ? tr("Sola rett over: start", "Sun overhead: start")
        : Math.abs(f - starDay) < 0.05
          ? tr("Samme stjerner igjen: 23 t 56 min", "Same stars again: 23 h 56 min")
          : f > 0.97
            ? tr("Sola rett over igjen: 24 t", "Sun overhead again: 24 h")
            : "";
    drawLabel(ctx, 14, 24, label, "#fde68a");
    drawLabel(
      ctx,
      w - 14,
      h - 14,
      tr("Stiplet: samme retning ut i rommet", "Dashed: the same direction in space"),
      "#7f93a8",
      "right",
    );
  },
  controls: () => `<label class="roche-slider">${tr("Dato", "Date")}
    <input type="range" min="1" max="365" step="1" value="${skyDay}" data-skyday
      aria-valuetext="${dateText(skyDay)}"></label>
    <p class="note" aria-live="polite" data-out>${orionText()}</p>`,
  act(el, article) {
    if (!el.matches("[data-skyday]")) return;
    skyDay = Number((el as HTMLInputElement).value);
    el.setAttribute("aria-valuetext", dateText(skyDay));
    output(article, orionText());
  },
};

// ── Precession ───────────────────────────────────────────────────────────────────────────────

/** Bright stars near the pole of the Earth's orbit: name, RA and Dec (J2000, degrees), magnitude. */
const POLE_STARS: readonly (readonly [name: string, ra: number, dec: number, mag: number])[] = [
  ["Polaris", 37.95, 89.264, 1.98],
  ["Kochab", 222.676, 74.156, 2.08],
  ["Thuban", 211.097, 64.376, 3.65],
  ["Vega", 279.235, 38.784, 0.03],
  ["Deneb", 310.358, 45.28, 1.25],
  ["Alderamin", 319.645, 62.586, 2.45],
  ["Errai", 354.837, 77.632, 3.21],
  ["Eltanin", 269.152, 51.489, 2.23],
  ["Dubhe", 165.932, 61.751, 1.79],
  ["Alkaid", 206.885, 49.313, 1.86],
  ["Alioth", 193.507, 55.96, 1.77],
  ["Schedar", 10.127, 56.537, 2.24],
  ["Caph", 2.295, 59.15, 2.28],
];
const STARS = POLE_STARS.map(([name, ra, dec, mag]) => {
  const [lon, lat] = ecliptic(ra, dec);
  return { name, lon, lat, mag };
});

/** Where the Sun enters each constellation along the ecliptic (J2000 longitude, IAU borders). */
const ZODIAC: readonly (readonly [from: number, no: string, en: string])[] = [
  [29.1, "Væren", "Aries"],
  [53.5, "Tyren", "Taurus"],
  [90.4, "Tvillingene", "Gemini"],
  [118.3, "Krepsen", "Cancer"],
  [138.2, "Løven", "Leo"],
  [174.2, "Jomfruen", "Virgo"],
  [218.0, "Vekten", "Libra"],
  [241.1, "Skorpionen", "Scorpius"],
  [247.7, "Slangebæreren", "Ophiuchus"],
  [266.6, "Skytten", "Sagittarius"],
  [299.7, "Steinbukken", "Capricornus"],
  [327.6, "Vannmannen", "Aquarius"],
  [351.6, "Fiskene", "Pisces"],
];

function constellationAt(longitude: number): string {
  let found = ZODIAC[ZODIAC.length - 1];
  for (const z of ZODIAC) if (longitude >= z[0]) found = z;
  return tr(found[1], found[2]);
}

let poleYear = YEAR;

const yearText = (year: number): string =>
  year < 0 ? tr(`${-year} f.Kr.`, `${-year} BC`) : tr(`år ${year}`, `AD ${year}`);

function precessionText(): string {
  const nearest = STARS.map((s) => ({ s, d: fromPole(poleYear, s.lon, s.lat) })).sort(
    (a, b) => a.d - b.d,
  )[0];
  const degrees = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 }).format(nearest.d);
  const pole =
    nearest.d < 5
      ? tr(
          `${nearest.s.name} er polarstjernen, ${degrees}° fra polen.`,
          `${nearest.s.name} is the pole star, ${degrees}° from the pole.`,
        )
      : tr(
          `Ingen klar polarstjerne; nærmest er ${nearest.s.name}, ${degrees}° unna.`,
          `No clear pole star; the nearest is ${nearest.s.name}, ${degrees}° away.`,
        );
  return `<b>${yearText(poleYear)}</b>: ${pole} ${tr("Ved vårjevndøgn står sola i", "At the spring equinox the Sun is in")} ${constellationAt(equinoxLongitude(poleYear))}.`;
}

const precessionCard: Card = {
  id: "precession",
  group: "sky",
  kind: "computed",
  title: tr("Polarstjernen byttes ut", "The pole star changes"),
  status: tr(
    "Jordaksen slingrer som en snurrebass, én runde på 25 772 år",
    "The Earth's axis wobbles like a spinning top, one round in 25,772 years",
  ),
  text: tr(
    "Månen og sola drar i jordas bule ved ekvator, og aksen svinger sakte rundt. Da pyramidene ble bygget, pekte den mot Thuban i Dragen. Polaris er nærmest polen rundt år 2100, og om 12 000 år er Vega polarstjernen. Vårjevndøgn flytter seg med: stjernetegnene i horoskopene ble satt for rundt 2 000 år siden, og i dag står sola i stjernebildet før det tegnet sier, nesten en hel måned forskjøvet. Rundt år 2600 går vårjevndøgnet inn i Vannmannen.",
    "The Moon and the Sun pull on the Earth's bulge at the equator, and the axis slowly swings round. When the pyramids were built it pointed at Thuban in Draco. Polaris is closest to the pole around AD 2100, and in 12,000 years Vega is the pole star. The spring equinox moves too: the star signs of horoscopes were set about 2,000 years ago, and today the Sun is in the constellation before the one the sign says, almost a whole month off. Around AD 2600 the spring equinox moves into Aquarius.",
  ),
  note: tr(
    "Stjernene fra Hipparcos (J2000) og grensene til stjernebildene fra IAU. Regnet med fast helning og uten stjernenes egenbevegelse, så tallene langt fram og tilbake er omtrentlige.",
    "Stars from Hipparcos (J2000) and the constellation borders from the IAU. Worked out with a fixed tilt and without the stars' own motion, so the numbers far ahead and back are approximate.",
  ),
  draw(ctx, w, h) {
    const cx = w / 2;
    const cy = h / 2 + 8;
    const scale = Math.min(w, h) / 2 / 46;
    const at = (lon: number, lat: number): [number, number] => {
      const r = (90 - lat) * scale;
      const a = ((lon - 90) * Math.PI) / 180;
      return [cx + Math.cos(a) * r, cy - Math.sin(a) * r];
    };
    ctx.strokeStyle = "rgba(148,180,220,0.3)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, 23.44 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = "10px JetBrains Mono, ui-monospace, monospace";
    for (const y of [-3000, 4000, 8000, 12000]) {
      const [x, yy] = at(poleLongitude(y), 90 - 23.44);
      ctx.fillStyle = "#7f93a8";
      ctx.beginPath();
      ctx.arc(x, yy, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillText(
        y < 0 ? `${-y} ${tr("f.Kr.", "BC")}` : String(y),
        x + (cx - x) * 0.2,
        yy + (cy - yy) * 0.2 + 3,
      );
    }
    for (const s of STARS) {
      const [x, y] = at(s.lon, s.lat);
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.2, 4 - s.mag), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.fillText(s.name, x + 6, y - 4);
    }
    const [px, py] = at(poleLongitude(poleYear), 90 - 23.44);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.moveTo(px - 13, py);
    ctx.lineTo(px + 13, py);
    ctx.moveTo(px, py - 13);
    ctx.lineTo(px, py + 13);
    ctx.stroke();
    drawLabel(ctx, 14, 24, yearText(poleYear), "#fde68a");
  },
  controls: () => `<label class="roche-slider">${tr("År", "Year")}
    <input type="range" min="-3000" max="16000" step="50" value="${Math.round(poleYear / 50) * 50}" data-year
      aria-valuetext="${yearText(poleYear)}"></label>
    <div class="seg" role="group" aria-label="${tr("Hopp til", "Jump to")}">
      <button type="button" data-jump="-2800">${tr("Pyramidene", "The pyramids")}</button>
      <button type="button" data-jump="${YEAR}">${tr("I dag", "Today")}</button>
      <button type="button" data-jump="2100">${tr("Polaris nærmest", "Polaris closest")}</button>
      <button type="button" data-jump="14000">${tr("Vega", "Vega")}</button></div>
    <p class="note" aria-live="polite" data-out>${precessionText()}</p>`,
  act(el, article) {
    const slider = article.querySelector<HTMLInputElement>("[data-year]");
    if (el.dataset.jump) {
      poleYear = Number(el.dataset.jump);
      if (slider) slider.value = String(poleYear);
    } else if (el === slider) {
      poleYear = Number(slider.value);
    } else return;
    slider?.setAttribute("aria-valuetext", yearText(poleYear));
    output(article, precessionText());
  },
};

export const SKY_CARDS: readonly Card[] = [noonCard, siderealCard, precessionCard];
