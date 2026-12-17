/* ORBIT, level 2: NASA's Deep Space Network right now. Three sites, Goldstone, Madrid and
   Canberra, spread round the Earth so one of them can always see a spacecraft. NASA's «DSN Now»
   publishes which dish talks to which spacecraft every few seconds (eyes.nasa.gov, open to any
   page). The spacecraft are named by their NAIF number, the same as in JPL's trajectories. */

export const URL_NOW = "https://eyes.nasa.gov/dsn/data/dsn.xml";
export const URL_CONFIG = "https://eyes.nasa.gov/dsn/config.xml";

export const SITES = { gdscc: "Goldstone", mdscc: "Madrid", cdscc: "Canberra" };
// The 70 m dishes; the rest are 34 m.
const BIG = new Set(["DSS14", "DSS43", "DSS63"]);
export const dishSize = (dish) => (BIG.has(dish) ? 70 : 34);

/* Where the spacecraft we have no trajectory for are, by NAIF number: at Mars, at the Moon, or
   close to the Earth (orbit, or the Lagrange points 1.5 million km out). Names for the ones
   NASA's list writes short. */
export const PLACES = {
  "-74": ["mars", "Mars Reconnaissance Orbiter"], "-41": ["mars", "Mars Express"], "-143": ["mars", "ExoMars TGO"],
  "-168": ["mars", "Perseverance"], "-76": ["mars", "Curiosity"], "-202": ["mars", "MAVEN"], "-53": ["mars", "Mars Odyssey"], "-62": ["mars", "Hope"],
  "-85": ["moon", "Lunar Reconnaissance Orbiter"], "-155": ["moon", "Danuri"], "-152": ["moon", "Chandrayaan-2"],
  "-170": ["earth", "James Webb"], "-21": ["earth", "SOHO"], "-92": ["earth", "ACE"], "-8": ["earth", "WIND"], "-78": ["earth", "DSCOVR"], "-95": ["earth", "TESS"], "-211": ["earth", "Nancy Grace Roman"],
};

const attrs = (tag) => {
  const out = {};
  for (const m of tag.matchAll(/(\w+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
};

/* The links in a DSN Now file: one per spacecraft and dish, with whether data goes up (to the
   spacecraft), down (to Earth), or both, and the fastest rate. Dishes that only test, or point
   at no spacecraft, are left out. */
export function parseNow(xml) {
  const links = [];
  let site = null;
  const re = /<(station|dish|upSignal|downSignal|target)\b([^>]*)>|<\/dish>/g;
  let dish = null;
  for (const m of xml.matchAll(re)) {
    if (!m[1]) {
      if (dish) for (const l of dish.links.values()) if (l.up || l.down) links.push(l);
      dish = null;
      continue;
    }
    const a = attrs(m[2]);
    if (m[1] === "station") site = a.name;
    else if (m[1] === "dish") dish = { name: a.name, site, activity: a.activity || "", links: new Map() };
    else if (dish && (m[1] === "upSignal" || m[1] === "downSignal")) {
      const id = Number(a.spacecraftID);
      if (!id || a.spacecraft === "DSN" || id === -99) continue;
      const key = a.spacecraft;
      const l = dish.links.get(key) || { sc: key, id, dish: dish.name, site, siteName: SITES[site] || site, size: dishSize(dish.name), up: false, down: false, rate: 0, band: a.band, rtlt: -1, range: -1 };
      const on = a.active === "true";
      if (m[1] === "upSignal") l.up ||= on;
      else l.down ||= on;
      if (on) l.rate = Math.max(l.rate, Number(a.dataRate) || 0);
      dish.links.set(key, l);
    } else if (dish && m[1] === "target") {
      const l = dish.links.get(a.name);
      if (l) {
        l.rtlt = Number(a.rtlt);
        l.range = Number(a.downlegRange);
      }
    }
  }
  return links;
}

// Friendly names from NASA's list: short name (lower case) -> full name.
export function parseNames(xml) {
  const out = {};
  for (const m of xml.matchAll(/<spacecraft\b([^>]*)>/g)) {
    const a = attrs(m[1]);
    if (a.name && a.friendlyName) out[a.name.toLowerCase()] = a.friendlyName;
  }
  return out;
}

// Bits per second, short.
export function rateText(bps, en) {
  if (!bps) return "–";
  if (bps >= 1e6) return `${(bps / 1e6).toFixed(bps >= 1e7 ? 0 : 1).replace(".", en ? "." : ",")} Mb/s`;
  if (bps >= 1e3) return `${(bps / 1e3).toFixed(bps >= 1e4 ? 0 : 1).replace(".", en ? "." : ",")} kb/s`;
  return `${Math.round(bps)} b/s`;
}

/* Fetch every `every` ms while `wanted()` says so, and hand the links to `done`. The query
   string gets past the hour-long cache in front of the file. */
export function poll(wanted, done, every = 10000) {
  let names = null, busy = false, last = 0;
  const tick = async () => {
    if (busy || !wanted() || document.hidden || Date.now() - last < every) return;
    busy = true;
    last = Date.now();
    try {
      if (!names) names = await fetch(URL_CONFIG).then((r) => r.text()).then(parseNames).catch(() => ({}));
      const xml = await fetch(`${URL_NOW}?r=${Math.floor(Date.now() / 5000)}`).then((r) => {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      });
      done(parseNow(xml), names, Date.now());
    } catch {
      done(null, names || {}, Date.now());
    } finally {
      busy = false;
    }
  };
  setInterval(tick, 1000);
  tick();
  return { now: () => ((last = 0), tick()) };
}
