/* ERDDAP's griddap as plain text (csv0: no header rows), the way the weather and the sea are
   fetched. */

/** Percent-encoded as Python's urllib.parse.quote(value, safe=","): brackets, parentheses and
    colons too. */
const quote = (text: string) =>
  encodeURIComponent(text)
    .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%2C/g, ",");

/** The query for several variables over the same selection. */
export const griddap = (base: string, variables: readonly string[], selection: string): string =>
  `${base}.csv0?${variables.map((v) => quote(v + selection)).join(",")}`;

/** A number from ERDDAP, or null for a missing one (NaN or a fill value). */
export function value(text: string): number | null {
  const v = Number(text);
  return Number.isNaN(v) || Math.abs(v) > 1e8 ? null : v;
}
