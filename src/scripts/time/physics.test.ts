import { describe, expect, it } from "vitest";
import {
  clockGain,
  dayHoursAgo,
  dayOfYear,
  daysPerYear,
  declination,
  ecliptic,
  equationOfTime,
  equinoxLongitude,
  fromPole,
  julianBehind,
  julianEquinox,
  solarNoon,
  summerTime,
  yearsPerDayOff,
} from "./physics.ts";

describe("the Sun as a clock", () => {
  it("counts days of the year", () => {
    expect(dayOfYear(new Date(Date.UTC(2027, 0, 1)))).toBe(1);
    expect(dayOfYear(new Date(Date.UTC(2027, 11, 31)))).toBe(365);
  });

  it("gives the known extremes of the equation of time", () => {
    // About +16.4 min early in November and −14.2 min in February.
    expect(equationOfTime(307)).toBeGreaterThan(16);
    expect(equationOfTime(42)).toBeLessThan(-14);
  });

  it("puts the Sun over the tropics at the solstices", () => {
    expect(declination(172)).toBeCloseTo(23.44, 0);
    expect(declination(355)).toBeCloseTo(-23.44, 0);
  });

  it("knows Norwegian summer time in 2027", () => {
    // 28 March to 31 October 2027.
    expect(summerTime(2027, 86)).toBe(false);
    expect(summerTime(2027, 87)).toBe(true);
    expect(summerTime(2027, 303)).toBe(true);
    expect(summerTime(2027, 304)).toBe(false);
  });

  it("puts noon in Oslo a little after 12 in winter and near 13:30 in summer", () => {
    const winter = solarNoon(10.75, 15, false);
    expect(winter).toBeGreaterThan(12 * 60 + 25);
    expect(winter).toBeLessThan(12 * 60 + 30);
    const summer = solarNoon(10.75, 180, true);
    expect(summer).toBeGreaterThan(13 * 60 + 18);
    expect(summer).toBeLessThan(13 * 60 + 22);
    // Vardø is over an hour ahead of Bergen.
    expect(solarNoon(5.32, 15, false) - solarNoon(31.11, 15, false)).toBeCloseTo(103, 0);
  });
});

describe("precession", () => {
  const thuban = ecliptic(211.097, 64.376);
  const polaris = ecliptic(37.95, 89.264);
  const vega = ecliptic(279.235, 38.784);

  it("has Polaris near the pole now and Thuban in Egypt's pyramid age", () => {
    expect(fromPole(2000, ...polaris)).toBeCloseTo(0.74, 1);
    expect(fromPole(2100, ...polaris)).toBeLessThan(0.6);
    expect(fromPole(-2800, ...thuban)).toBeLessThan(1);
    expect(fromPole(2000, ...thuban)).toBeGreaterThan(25);
  });

  it("brings Vega close in about 12 000 years", () => {
    expect(fromPole(14_000, ...vega)).toBeLessThan(6);
  });

  it("moves the spring equinox into Aquarius around 2600", () => {
    // The border between Pisces and Aquarius on the ecliptic is near 351.6° (J2000).
    expect(equinoxLongitude(2500)).toBeGreaterThan(351.6);
    expect(equinoxLongitude(2700)).toBeLessThan(351.6);
  });
});

describe("the calendars", () => {
  it("knows the days skipped in Norway, Russia and later", () => {
    expect(julianBehind(1700)).toBe(11);
    expect(julianBehind(1918)).toBe(13);
    expect(julianBehind(2100)).toBe(14);
  });

  it("drifts the Julian equinox a day every 128 years", () => {
    expect(julianEquinox(2027)).toBeCloseTo(7.7, 1);
    expect(yearsPerDayOff(365.25)).toBeCloseTo(128, 0);
    expect(yearsPerDayOff(365.2425)).toBeGreaterThan(3000);
  });
});

describe("clocks", () => {
  it("runs a clock 1 m up 1.1e-16 faster", () => {
    expect(clockGain(1)).toBeCloseTo(1.09e-16, 18);
  });

  it("gives the known gains and losses in orbit", () => {
    expect(clockGain(408_000, true) * 86_400e6).toBeCloseTo(-24.6, 0);
    expect(clockGain(20_200_000, true) * 86_400e6).toBeCloseTo(38.5, 0);
  });

  it("makes the day shorter further back", () => {
    expect(dayHoursAgo(0)).toBe(24);
    expect(dayHoursAgo(400)).toBeCloseTo(21.9, 5);
    expect(daysPerYear(21.9)).toBeCloseTo(400, 0);
    expect(dayHoursAgo(1000)).toBeGreaterThan(18.7);
    expect(dayHoursAgo(1000)).toBeLessThan(21.9);
  });
});
