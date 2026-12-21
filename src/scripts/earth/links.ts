/* ORBIT, level 1: the address. What is shown is kept in the hash (#mode=debris&select=25544), so
   a link opens the same view. */

// The views (#mode=…); "active" is the start and has no key.
export type Mode =
  | "active"
  | "debris"
  | "norway"
  | "history"
  | "weather"
  | "whatif"
  | "eclipses"
  | "now"
  | "light"
  | "constellations"
  | "encounters"
  | "plates"
  | "magnetic"
  | "geoid"
  | "climate";
export const MODES: Mode[] = [
  "debris",
  "norway",
  "history",
  "weather",
  "whatif",
  "eclipses",
  "now",
  "light",
  "constellations",
  "encounters",
  "plates",
  "magnetic",
  "geoid",
  "climate",
];
// Links from before the page was in English: #modus=rusk&velg=25544 and so on. They are read
// once and the address rewritten with the new names.
const OLD_KEYS: Record<string, string> = {
  modus: "mode",
  velg: "select",
  aar: "year",
  hoyde: "height",
  mote: "encounter",
  formork: "eclipse",
  vis: "show",
};
const OLD_VALUES: Record<string, Record<string, string>> = {
  mode: {
    aktive: "active",
    rusk: "debris",
    svermer: "constellations",
    norge: "norway",
    vaer: "weather",
    naa: "now",
    lys: "light",
    historie: "history",
    hvaom: "whatif",
    moter: "encounters",
    formork: "eclipses",
  },
  show: { alle: "all", skjelv: "quakes" },
};
export function legacyHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  let changed = false;
  for (const [old, key] of Object.entries(OLD_KEYS)) {
    if (!h.has(old)) continue;
    let v = h.get(old) ?? "";
    v = OLD_VALUES[key]?.[v] ?? v;
    if (key === "eclipse") v = v.replace(/^sol-/, "solar-").replace(/^maane-/, "lunar-");
    h.delete(old);
    if (!h.has(key)) h.set(key, v);
    changed = true;
  }
  if (h.get("mode") === "active") h.delete("mode");
  if (changed)
    window.history.replaceState(
      null,
      "",
      h.toString() ? `#${h}` : location.pathname + location.search,
    );
}

/** The address's hash as parameters. */
export const hashParams = () => new URLSearchParams(location.hash.slice(1));
/** A value from the hash, or null. */
export const hashGet = (key: string) => hashParams().get(key);
/** Set a value in the hash, or take it away (null), without a new history entry. */
export function hashSet(key: string, value: string | number | null) {
  const h = hashParams();
  if (value == null) h.delete(key);
  else h.set(key, String(value));
  window.history.replaceState(
    null,
    "",
    h.toString() ? `#${h}` : location.pathname + location.search,
  );
}
