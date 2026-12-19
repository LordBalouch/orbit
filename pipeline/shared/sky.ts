/* Positions on the sky and in space. Galactic coordinates: x towards the centre of the Milky
   Way, z towards the north galactic pole, the Sun at the origin. */

const RADIANS = Math.PI / 180;

export function galacticXyz(
  lonDeg: number,
  latDeg: number,
  distance: number,
): [number, number, number] {
  const lon = lonDeg * RADIANS;
  const lat = latDeg * RADIANS;
  return [
    distance * Math.cos(lat) * Math.cos(lon),
    distance * Math.cos(lat) * Math.sin(lon),
    distance * Math.sin(lat),
  ];
}

/** Equatorial (J2000) to galactic coordinates, in degrees. */
export function equatorialToGalactic(raDeg: number, decDeg: number): [lon: number, lat: number] {
  const raPole = 192.85948 * RADIANS;
  const decPole = 27.12825 * RADIANS;
  const lonNorthPole = 122.93192 * RADIANS;
  const ra = raDeg * RADIANS;
  const dec = decDeg * RADIANS;
  const lat = Math.asin(
    Math.sin(decPole) * Math.sin(dec) + Math.cos(decPole) * Math.cos(dec) * Math.cos(ra - raPole),
  );
  const y = Math.cos(dec) * Math.sin(ra - raPole);
  const x =
    Math.cos(decPole) * Math.sin(dec) - Math.sin(decPole) * Math.cos(dec) * Math.cos(ra - raPole);
  const lon = ((((lonNorthPole - Math.atan2(y, x)) / RADIANS) % 360) + 360) % 360;
  return [lon, lat / RADIANS];
}

/** ICRS to galactic, the rotation that defines galactic coordinates (Hipparcos, used by Gaia). */
const ICRS_TO_GALACTIC = [
  [-0.0548755604162154, -0.873437090234885, -0.4838350155487132],
  [0.4941094278755837, -0.4448296299600112, 0.746982244497219],
  [-0.8676661490190047, -0.1980763734312015, 0.4559837761750669],
] as const;

export type Vector = [number, number, number];

/** A direction in ICRS, from right ascension and declination in degrees. */
export function equatorialUnit(raDeg: number, decDeg: number): Vector {
  const ra = raDeg * RADIANS;
  const dec = decDeg * RADIANS;
  return [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
}

/** An ICRS vector turned into galactic coordinates. */
export function toGalactic(v: readonly number[]): Vector {
  const [a, b, c] = ICRS_TO_GALACTIC.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
  return [a, b, c];
}

/** Galactic x, y, z of something at (ra, dec) degrees and a distance, in the distance's unit. */
export function galacticOfEquatorial(raDeg: number, decDeg: number, distance: number): Vector {
  const [x, y, z] = toGalactic(equatorialUnit(raDeg, decDeg));
  return [x * distance, y * distance, z * distance];
}
