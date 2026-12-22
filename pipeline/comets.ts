/* The comets near the Sun now, for level 2: every comet in JPL's Small-Body Database with its
   closest pass to the Sun within a year back and two years ahead, closer than 4 AU, and with
   the two numbers that say how bright it gets (M1, the total magnitude at 1 AU from both the
   Sun and the Earth, and K1, how fast it brightens towards the Sun). The page works out where
   each is and how bright it looks today.

    node pipeline/comets.ts      # to public/data/comets.json

JPL's answer carries no CORS header, so the page cannot ask by itself. */

import type { CometsFile } from "../src/scripts/solar-system/data.ts";
import { writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";
import { DATA_DIR } from "./shared/paths.ts";

const OUT = `${DATA_DIR}comets.json`;
const SBDB = "https://ssd-api.jpl.nasa.gov/sbdb_query.api";
const FIELDS = ["full_name", "pdes", "q", "e", "i", "om", "w", "tp", "M1", "K1"];

const jdOf = (ms: number) => ms / 86400000 + 2440587.5;

/** The rows JPL returns, turned into comets; those without M1 or K1 are left out. */
export function parseComets(answer: {
  fields: string[];
  data: (string | null)[][];
}): CometsFile["comets"] {
  const at = Object.fromEntries(answer.fields.map((f, k) => [f, k]));
  const num = (row: (string | null)[], f: string) => {
    const v = row[at[f]];
    return v === null || v === "" ? Number.NaN : Number(v);
  };
  return answer.data
    .map((row) => ({
      name: (row[at.full_name] ?? "").trim(),
      pdes: row[at.pdes] ?? "",
      q: num(row, "q"),
      e: num(row, "e"),
      i: num(row, "i"),
      node: num(row, "om"),
      peri: num(row, "w"),
      tp: num(row, "tp"),
      M1: num(row, "M1"),
      K1: num(row, "K1"),
    }))
    .filter((c) => [c.q, c.e, c.i, c.node, c.peri, c.tp, c.M1, c.K1].every(Number.isFinite));
}

export async function fetchComets(now = new Date()): Promise<CometsFile> {
  const jd = Math.round(jdOf(now.getTime()));
  const cdata = JSON.stringify({ AND: ["q|LT|4", `tp|RG|${jd - 365}|${jd + 730}`] });
  const url = `${SBDB}?${new URLSearchParams({ fields: FIELDS.join(","), "sb-kind": "c", "full-prec": "1", "sb-cdata": cdata })}`;
  const answer = JSON.parse(await getText(url)) as { fields: string[]; data: (string | null)[][] };
  return { fetched: `${now.toISOString().slice(0, 16)}Z`, comets: parseComets(answer) };
}

if (import.meta.main) {
  const data = await fetchComets();
  writeJson(OUT, data);
  console.error(`Comets: ${data.comets.length} near the Sun this year and next`);
}
