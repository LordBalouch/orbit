/* ORBIT, theme: sizes. The arithmetic of "lay it over Norway": an azimuthal equidistant map
   centred on a place, so a circle round the place is true on the ground at any size, and the
   cities a thing would reach from there. */

import { LOCALE, tr } from "../shared/language.ts";

const EARTH_KM = 6371;
const RAD = Math.PI / 180;
/** Half the way round the Earth: a circle this wide covers all of it. */
export const HALF_ROUND_KM = Math.PI * EARTH_KM;

export interface Place {
  name: string;
  lon: number;
  lat: number;
}

/** The places to centre on, then the cities to measure against: name in Norwegian and English. */
const P = (no: string, en: string, lon: number, lat: number) => ({ name: tr(no, en), lon, lat });

export const CENTRES: readonly Place[] = [
  P("Oslo", "Oslo", 10.75, 59.91),
  P("Bergen", "Bergen", 5.32, 60.39),
  P("Trondheim", "Trondheim", 10.4, 63.43),
  P("Bodø", "Bodø", 14.4, 67.28),
  P("Tromsø", "Tromsø", 18.96, 69.65),
];

export const CITIES: readonly Place[] = [
  ...CENTRES,
  P("Stavanger", "Stavanger", 5.73, 58.97),
  P("Kristiansand", "Kristiansand", 8.0, 58.15),
  P("Lillehammer", "Lillehammer", 10.47, 61.12),
  P("Ålesund", "Ålesund", 6.15, 62.47),
  P("Hammerfest", "Hammerfest", 23.68, 70.66),
  P("Kirkenes", "Kirkenes", 30.05, 69.73),
  P("Stockholm", "Stockholm", 18.07, 59.33),
  P("København", "Copenhagen", 12.57, 55.68),
  P("Helsingfors", "Helsinki", 24.94, 60.17),
  P("Berlin", "Berlin", 13.4, 52.52),
  P("London", "London", -0.13, 51.51),
  P("Paris", "Paris", 2.35, 48.86),
  P("Roma", "Rome", 12.5, 41.9),
  P("Madrid", "Madrid", -3.7, 40.42),
  P("Moskva", "Moscow", 37.62, 55.76),
  P("Reykjavík", "Reykjavík", -21.94, 64.15),
  P("Nordpolen", "the North Pole", 0, 90),
  P("Kairo", "Cairo", 31.24, 30.04),
  P("New York", "New York", -74, 40.71),
  P("Beijing", "Beijing", 116.4, 39.9),
  P("Tokyo", "Tokyo", 139.69, 35.69),
  P("Cape Town", "Cape Town", 18.42, -33.92),
  P("Sydney", "Sydney", 151.21, -33.87),
];

/** A point on the map in km east and north of the centre, or null right at the far side. */
export function project(centre: Place, lon: number, lat: number): [number, number] | null {
  const f1 = centre.lat * RAD;
  const f = lat * RAD;
  const dl = (lon - centre.lon) * RAD;
  const cosC = Math.sin(f1) * Math.sin(f) + Math.cos(f1) * Math.cos(f) * Math.cos(dl);
  const c = Math.acos(Math.max(-1, Math.min(1, cosC)));
  if (c < 1e-9) return [0, 0];
  if (Math.PI - c < 1e-6) return null;
  const k = (EARTH_KM * c) / Math.sin(c);
  return [
    k * Math.cos(f) * Math.sin(dl),
    k * (Math.cos(f1) * Math.sin(f) - Math.sin(f1) * Math.cos(f) * Math.cos(dl)),
  ];
}

/** Back from the map to longitude and latitude. */
export function unproject(centre: Place, x: number, y: number): [number, number] {
  const rho = Math.hypot(x, y);
  if (rho < 1e-9) return [centre.lon, centre.lat];
  const c = rho / EARTH_KM;
  const f1 = centre.lat * RAD;
  const lat = Math.asin(Math.cos(c) * Math.sin(f1) + (y * Math.sin(c) * Math.cos(f1)) / rho);
  const lon =
    centre.lon * RAD +
    Math.atan2(x * Math.sin(c), rho * Math.cos(f1) * Math.cos(c) - y * Math.sin(f1) * Math.sin(c));
  const wrapped = ((((lon / RAD + 180) % 360) + 360) % 360) - 180;
  return [wrapped, lat / RAD];
}

/** The distance along the ground between two places, in km. */
export function groundKm(a: Place, b: Place): number {
  const p = project(a, b.lon, b.lat);
  return p ? Math.hypot(p[0], p[1]) : HALF_ROUND_KM;
}

const km = (x: number) =>
  `${new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: x < 100 ? 2 : 3 }).format(x)} km`;

/** What a thing `radiusKm` across from its middle reaches from the centre, in a sentence. */
export function reachText(centre: Place, radiusKm: number): string {
  if (radiusKm >= HALF_ROUND_KM)
    return tr(
      `Den er ${km(radiusKm * 2)} bred og dekker hele jordkloden, langt over på den andre siden.`,
      `It is ${km(radiusKm * 2)} across and covers the whole globe, far round to the other side.`,
    );
  const others = CITIES.filter((c) => c.name !== centre.name).map((c) => ({
    c,
    d: groundKm(centre, c),
  }));
  const inside = others.filter((o) => o.d <= radiusKm).sort((a, b) => b.d - a.d);
  if (inside.length)
    return tr(
      `Lagt midt på ${centre.name} rekker kanten ${km(radiusKm)} ut, forbi ${inside[0].c.name} (${km(inside[0].d)} unna).`,
      `Laid with its middle on ${centre.name}, its edge reaches ${km(radiusKm)} out, past ${inside[0].c.name} (${km(inside[0].d)} away).`,
    );
  const nearest = others.reduce((a, b) => (b.d < a.d ? b : a));
  return tr(
    `Lagt midt på ${centre.name} rekker kanten ${km(radiusKm)} ut, ikke helt til ${nearest.c.name} (${km(nearest.d)} unna).`,
    `Laid with its middle on ${centre.name}, its edge reaches ${km(radiusKm)} out, not quite to ${nearest.c.name} (${km(nearest.d)} away).`,
  );
}

/** Half the width of the map round the centre, in km: room for the thing and the land round it. */
export const viewHalfKm = (radiusKm: number): number =>
  Math.max(radiusKm * 1.35, Math.min(1000, radiusKm * 30));
