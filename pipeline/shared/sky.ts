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
