/* ORBIT, theme: the distance ladder. Distances and angles in words. */

import { LOCALE, tr } from "../shared/language.ts";
import { AU_KM, LIGHT_YEAR_KM } from "./ladder.ts";

export const fmt = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 });
export const fmt0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
export const fmt1 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
export const fmt2 = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function lightYearsText(ly: number): string {
  if (ly >= 1e9)
    return tr(
      `${fmt.format(ly / 1e9)} milliarder lysår`,
      `${fmt.format(ly / 1e9)} billion light years`,
    );
  if (ly >= 1e6)
    return tr(
      `${fmt.format(ly / 1e6)} millioner lysår`,
      `${fmt.format(ly / 1e6)} million light years`,
    );
  if (ly >= 0.5) return tr(`${fmt.format(ly)} lysår`, `${fmt.format(ly)} light years`);
  const km = ly * LIGHT_YEAR_KM;
  if (km > 1e9) return `${fmt.format(km / AU_KM)} AU`;
  return `${fmt0.format(km)} km`;
}

export function shortLightYears(ly: number): string {
  if (ly >= 1e9) return tr(`${fmt.format(ly / 1e9)} mrd. lysår`, `${fmt.format(ly / 1e9)} bn ly`);
  if (ly >= 1e6) return tr(`${fmt.format(ly / 1e6)} mill. lysår`, `${fmt.format(ly / 1e6)}M ly`);
  if (ly >= 1) return tr(`${fmt.format(ly)} lysår`, `${fmt.format(ly)} ly`);
  return lightYearsText(ly);
}

/** An angle in arc seconds, as small as they get. */
export function arcText(arcsec: number): string {
  if (arcsec >= 0.1) return `${fmt.format(arcsec)}″`;
  if (arcsec >= 1e-4) return `${fmt.format(arcsec * 1000)} ${tr("tusendels", "milli")}″`;
  return `${fmt.format(arcsec * 1e6)} ${tr("milliontedels", "micro")}″`;
}
