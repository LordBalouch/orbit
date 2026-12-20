/* What the James Webb Space Telescope is looking at: the week's observing schedule from STScI,
   for the panel on level 2. STScI publishes a plain text table each week, about a week ahead,
   with every visit: when it starts, how long it lasts, the instrument, the target and its
   category. The page picks the visit going on now.

    node pipeline/jwst.ts      # to public/data/jwst.json

The newest two files are read, so the start of a week is covered even before its file is out. */

import type { JwstFile, JwstVisit } from "../src/scripts/solar-system/data.ts";
import { writeJson } from "./shared/files.ts";
import { getText } from "./shared/http.ts";
import { DATA_DIR } from "./shared/paths.ts";

const OUT = `${DATA_DIR}jwst.json`;
const BASE = "https://www.stsci.edu";
const PAGE = `${BASE}/jwst/science-execution/observing-schedules`;
const FILE_RE =
  /href="(\/files\/[^"]*observing-schedules\/_documents\/(\d{8})_report_\d{8}\.txt)"/g;
/** Kept: visits with a target. Station keeping, darks and the like are not. */
const KEEP = ["PRIME TARGETED", "PRIME WFSC"];

/** "00/01:37:06" (days/hh:mm:ss) in seconds. */
export function duration(text: string): number {
  const m = /^(\d+)\/(\d+):(\d+):(\d+)$/.exec(text.trim());
  if (!m) return 0;
  const [d, h, mi, s] = m.slice(1).map(Number);
  return ((d * 24 + h) * 60 + mi) * 60 + s;
}

/** The visits in one week's file. */
export function parse(text: string): JwstVisit[] {
  const lines = text.split(/\r?\n/);
  const dash = lines.findIndex((line) => line.startsWith("-----"));
  if (dash < 0) return [];
  // The columns' spans, from the line of dashes under the header.
  const starts = [...lines[dash].matchAll(/-+/g)].map((m) => m.index);
  const cut = (line: string, k: number) =>
    line.slice(starts[k], k + 1 < starts.length ? starts[k + 1] : undefined).trim();
  const names = starts.map((_, k) => cut(lines[dash - 1], k));
  const out: JwstVisit[] = [];
  for (const line of lines.slice(dash + 1)) {
    const cells = Object.fromEntries(names.map((name, k) => [name, cut(line, k)]));
    const start = cells["SCHEDULED START TIME"] ?? "";
    const kind = cells["VISIT TYPE"] ?? "";
    if (
      !/^\d{4}-\d\d-\d\dT/.test(start) ||
      !KEEP.some((k) => kind.startsWith(k)) ||
      !cells["TARGET NAME"]
    )
      continue;
    out.push({
      start: `${start.replace("Z", "+00:00").slice(0, 19)}Z`,
      duration: duration(cells.DURATION ?? ""),
      instrument: cells["SCIENCE INSTRUMENT AND MODE"] ?? "",
      target: cells["TARGET NAME"],
      category: cells.CATEGORY ?? "",
      keywords: cells.KEYWORDS ?? "",
    });
  }
  return out;
}

export async function fetchSchedule(now = new Date()): Promise<JwstFile> {
  const page = await getText(PAGE, { timeoutSeconds: 60 });
  const found = new Map([...page.matchAll(FILE_RE)].map((m) => [`${m[2]} ${m[1]}`, m[1]]));
  const files = [...found.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 2)
    .map(([, path]) => path);
  if (!files.length) throw new Error("Found no JWST schedules on the STScI page");
  const visits = new Map<string, JwstVisit>();
  for (const path of [...files].reverse())
    for (const v of parse(await getText(BASE + path, { timeoutSeconds: 60 })))
      visits.set(v.start, v); // the newer file wins where they overlap
  const rows = [...visits.values()].sort((a, b) => (a.start < b.start ? -1 : 1));
  // From a day ago, so the visit going on now is there.
  const since = `${new Date(now.getTime() - 864e5).toISOString().slice(0, 19)}Z`;
  const recent = rows.filter((v) => v.start >= since);
  return {
    source: BASE + files[0],
    fetched: `${now.toISOString().slice(0, 16)}Z`,
    visits: recent.length ? recent : rows.slice(-20),
  };
}

if (import.meta.main) {
  const data = await fetchSchedule();
  writeJson(OUT, data);
  const { visits } = data;
  console.error(
    `JWST: ${visits.length} visits from ${visits[0].start} to ${visits[visits.length - 1].start}`,
  );
}
