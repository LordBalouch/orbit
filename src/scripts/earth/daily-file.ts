/* The files the daily job keeps with the site (data/earth/…, see pipeline/earth-now.ts). */

/** A daily file, if it is there and new enough; otherwise null, and the caller asks the source. */
export async function dailyFile<T extends { fetched: string }>(
  name: string,
  maxDays = 2,
): Promise<T | null> {
  try {
    const r = await fetch(`data/earth/${name}`);
    if (!r.ok) return null;
    const file = (await r.json()) as T;
    return Date.now() - Date.parse(file.fetched) < maxDays * 864e5 ? file : null;
  } catch {
    return null;
  }
}
