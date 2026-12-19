/* VizieR (CDS, Strasbourg): astronomical catalogues as tab-separated text. */

import { getBytes } from "./http.ts";

const MIRRORS = [
  "https://vizier.idia.ac.za/viz-bin/asu-tsv",
  "https://vizier.cds.unistra.fr/viz-bin/asu-tsv",
  "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv",
];

export type VizierRow = Record<string, string>;

/** The rows of a VizieR tab-separated answer (one table): comments start with #, then a header,
    a line of units and a line of dashes. */
export function vizierRows(text: string): VizierRow[] {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith("#"));
  if (lines.length < 3 || !lines[2].startsWith("-") || !lines[0].includes("\t")) return [];
  const head = lines[0].split("\t").map((h) => h.trim());
  return lines.slice(3).map((line) => {
    const values = line.split("\t");
    return Object.fromEntries(
      head.map((h, k) => [h, (values[k] ?? "").trim()]).filter((_, k) => k < values.length),
    );
  });
}

/** A number from a catalogue, or null when it is blank or not a number. */
export function numberOf(text: string | undefined | null): number | null {
  if (text === undefined || text === null || text.trim() === "") return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A VizieR table as tab-separated text, from the first mirror that answers in full. */
export async function vizier(params: Record<string, string>): Promise<Uint8Array> {
  const query = new URLSearchParams({ ...params, "-out.max": "unlimited" });
  const errors: string[] = [];
  for (const base of MIRRORS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const data = await getBytes(`${base}?${query}`, { timeoutSeconds: 300 });
        const text = new TextDecoder().decode(data);
        if (!text.includes("QUERY_STATUS=ERROR") && vizierRows(text).length) return data;
        errors.push(`${base}: no rows`);
      } catch (error) {
        errors.push(`${base}: ${(error as Error).message}`);
      }
      await sleep(5000);
    }
  }
  throw new Error(`VizieR did not answer: ${errors.join("; ")}`);
}
