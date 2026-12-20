/* CSV as the archives write it: a header row, commas, and quotes round fields that hold a
   comma or a quote (a quote inside is doubled). */

export type CsvRow = Record<string, string>;

/** The fields of every line, quotes taken away. */
export function csvLines(text: string): string[][] {
  const lines: string[][] = [];
  let fields: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      fields.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      fields.push(field);
      lines.push(fields);
      fields = [];
      field = "";
    } else field += c;
  }
  if (field || fields.length) {
    fields.push(field);
    lines.push(fields);
  }
  return lines;
}

/** One object per line, keyed by the header. */
export function csvRows(text: string): CsvRow[] {
  const [header, ...lines] = csvLines(text);
  return lines.map((fields) => Object.fromEntries(header.map((key, k) => [key, fields[k] ?? ""])));
}
