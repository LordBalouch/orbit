/* HTML text in the pages some sources publish. */

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  pm: "±",
  plusmn: "±",
  times: "×",
  mdash: "—",
  ndash: "–",
  dagger: "†",
  lambda: "λ",
  rho: "ρ",
  straightphi: "φ",
};

/** HTML entities to characters (the ones JPL's pages use, and numeric ones). */
export const unescapeHtml = (text: string): string =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code =
        name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return String.fromCodePoint(code);
    }
    return ENTITIES[name] ?? whole;
  });

/** The tags taken out, `by` in their place. */
export const stripTags = (html: string, by = ""): string => html.replace(/<[^>]+>/g, by);
