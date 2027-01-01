/* ORBIT, theme: time. The sums behind the cards: when the Sun is highest where you are (the
   equation of time), how the pole of the sky circles in 25 772 years (precession), how the Julian
   and Gregorian calendars drift apart, and how much faster a clock runs higher up. */

const DEG = Math.PI / 180;

/** The day of the year, 1 to 366, of a date (in UTC). */
export function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  return Math.floor((date.getTime() - start) / 86_400e3) + 1;
}

/** The fractional year in radians at noon on a day of the year (NOAA's formulas). */
const yearAngle = (day: number): number => ((2 * Math.PI) / 365) * (day - 1);

/** The equation of time in minutes: how far a sundial is ahead of an even clock. */
export function equationOfTime(day: number): number {
  const g = yearAngle(day);
  return (
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g))
  );
}

/** How far north of the equator the Sun stands (degrees) on a day of the year. */
export function declination(day: number): number {
  const g = yearAngle(day);
  return (
    (0.006918 -
      0.399912 * Math.cos(g) +
      0.070257 * Math.sin(g) -
      0.006758 * Math.cos(2 * g) +
      0.000907 * Math.sin(2 * g) -
      0.002697 * Math.cos(3 * g) +
      0.00148 * Math.sin(3 * g)) /
    DEG
  );
}

/** The last Sunday of a month (0-based) as a day of the year. */
function lastSunday(year: number, month: number): number {
  const last = new Date(Date.UTC(year, month + 1, 0));
  last.setUTCDate(last.getUTCDate() - last.getUTCDay());
  return dayOfYear(last);
}

/** Whether Norway keeps summer time on a day of the year (last Sunday of March to of October). */
export const summerTime = (year: number, day: number): boolean =>
  day >= lastSunday(year, 2) && day < lastSunday(year, 9);

/**
 * The clock time, in minutes after midnight, when the Sun is highest at a longitude (degrees
 * east) in Norwegian time (UTC+1, UTC+2 in summer).
 */
export function solarNoon(longitude: number, day: number, summer: boolean): number {
  const utc = 720 - 4 * longitude - equationOfTime(day);
  return utc + (summer ? 120 : 60);
}

// ── Precession ───────────────────────────────────────────────────────────────────────────────

const PRECESSION_YEARS = 25_772;
const OBLIQUITY = 23.4393;

/** A star's place against the pole of the Earth's orbit: longitude and latitude (degrees). */
export function ecliptic(ra: number, dec: number): [longitude: number, latitude: number] {
  const e = OBLIQUITY * DEG;
  const a = ra * DEG;
  const d = dec * DEG;
  const lon = Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a));
  const lat = Math.asin(Math.sin(d) * Math.cos(e) - Math.cos(d) * Math.sin(e) * Math.sin(a));
  return [(lon / DEG + 360) % 360, lat / DEG];
}

/** Where the north pole of the sky points in a year, as ecliptic longitude (degrees, J2000). */
export const poleLongitude = (year: number): number =>
  (((90 - (360 * (year - 2000)) / PRECESSION_YEARS) % 360) + 360) % 360;

/** Where the Sun stands at the spring equinox in a year, as ecliptic longitude (J2000). */
export const equinoxLongitude = (year: number): number =>
  (((-(360 * (year - 2000)) / PRECESSION_YEARS) % 360) + 360) % 360;

/** The angle (degrees) between the pole of the sky in a year and a point on the sky. */
export function fromPole(year: number, longitude: number, latitude: number): number {
  const pl = poleLongitude(year) * DEG;
  const pb = (90 - OBLIQUITY) * DEG;
  const l = longitude * DEG;
  const b = latitude * DEG;
  const c = Math.sin(pb) * Math.sin(b) + Math.cos(pb) * Math.cos(b) * Math.cos(l - pl);
  return Math.acos(Math.min(1, Math.max(-1, c))) / DEG;
}

// ── The calendars ────────────────────────────────────────────────────────────────────────────

const TROPICAL_YEAR = 365.24219;

/** How many days the Julian calendar is behind the Gregorian in a year (after 1 March). */
export const julianBehind = (year: number): number =>
  Math.floor(year / 100) - Math.floor(year / 400) - 2;

/** The Julian date in March of the spring equinox in a year (it was the 21st in AD 325). */
export const julianEquinox = (year: number): number => 21 - (year - 325) / 128;

/** Years for an average calendar year to be one day off the seasons. */
export const yearsPerDayOff = (calendarYear: number): number =>
  1 / Math.abs(calendarYear - TROPICAL_YEAR);

// ── Clocks and gravity ───────────────────────────────────────────────────────────────────────

const GM = 3.986004418e14;
const EARTH_RADIUS = 6_371_000;
const C2 = 299_792_458 ** 2;

/**
 * How much faster a clock runs (a fraction; negative is slower) at a height in metres than at
 * sea level, with the slowing from its speed if it is in orbit.
 */
export function clockGain(height: number, orbiting = false): number {
  const gravity = (GM / EARTH_RADIUS - GM / (EARTH_RADIUS + height)) / C2;
  const speed = orbiting ? GM / (EARTH_RADIUS + height) / (2 * C2) : 0;
  return gravity - speed;
}

// ── The day getting longer ───────────────────────────────────────────────────────────────────

/** Measured lengths of the day in the past: millions of years ago, hours, and who measured. */
export const DAY_LENGTHS: readonly (readonly [myr: number, hours: number, source: string])[] = [
  [0, 24, ""],
  [70, 23.5, "de Winter mfl. 2020"],
  [400, 21.9, "Wells 1963"],
  [620, 21.9, "Williams 2000"],
  [1400, 18.7, "Meyers og Malinverno 2018"],
];

/** The length of the day (hours) a number of millions of years ago, between the measurements. */
export function dayHoursAgo(myr: number): number {
  const rows = DAY_LENGTHS;
  for (let k = 1; k < rows.length; k++) {
    if (myr <= rows[k][0]) {
      const [m0, h0] = rows[k - 1];
      const [m1, h1] = rows[k];
      return h0 + ((myr - m0) / (m1 - m0)) * (h1 - h0);
    }
  }
  return rows[rows.length - 1][1];
}

/** Days in a year when the day was this long (the year itself is as long as now). */
export const daysPerYear = (dayHours: number): number => (365.25 * 24) / dayHours;
