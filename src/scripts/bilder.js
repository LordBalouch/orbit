/* ORBIT, level 1: pictures of the Earth taken from space, fetched straight from NASA (both are
   open and allow the browser to ask).
   - The whole Earth from DSCOVR, 1.5 million km away towards the Sun: NASA's EPIC camera takes
     about a dozen a day, each with the point it looks down on.
   - Photos astronauts have taken of a country, from NASA's image library. Only the crew photos
     are kept (ids such as iss040e071527, sts066-110-041 or SL3-33-156); the library's search is
     by words, so not every picture is exactly of that place. */
import { tr } from "./shared/language.ts";

let epic = null;
// The latest day of EPIC pictures, oldest first: { url, t, lat, lon, km }.
export function epicDay() {
  epic ??= fetch("https://epic.gsfc.nasa.gov/api/natural")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`EPIC ${r.status}`))))
    .then((list) => list.map((e) => {
      const [d] = e.date.split(" "), [y, m, day] = d.split("-");
      const p = e.dscovr_j2000_position;
      return {
        url: `https://epic.gsfc.nasa.gov/archive/natural/${y}/${m}/${day}/jpg/${e.image}.jpg`,
        t: Date.parse(e.date.replace(" ", "T") + "Z"),
        lat: e.centroid_coordinates.lat, lon: e.centroid_coordinates.lon,
        km: p ? Math.hypot(p.x, p.y, p.z) : null,
      };
    }).sort((a, b) => a.t - b.t));
  epic.catch(() => (epic = null));
  return epic;
}

const CREW = /^(iss\d|sts|sl\d|as\d|ast|ISS|STS|SL\d)/i;
const photoCache = new Map();
// Up to `max` crew photos for a place name: { id, title, thumb, page, year }.
export function crewPhotos(name, max = 4) {
  if (!photoCache.has(name)) {
    const q = encodeURIComponent(`${name} earth observation`);
    photoCache.set(name, fetch(`https://images-api.nasa.gov/search?q=${q}&media_type=image`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`NASA ${r.status}`))))
      .then((d) => d.collection.items.map((it) => {
        const D = it.data?.[0] || {}, href = it.links?.[0]?.href || "";
        return { id: D.nasa_id || "", title: D.title || "", year: (D.date_created || "").slice(0, 4), thumb: href.replace("~medium", "~thumb"), page: `https://images.nasa.gov/details/${D.nasa_id}` };
      }).filter((p) => CREW.test(p.id) && p.thumb).slice(0, max))
      .catch(() => {
        photoCache.delete(name);
        return [];
      }));
  }
  return photoCache.get(name);
}

export const photosNote = () => tr("Fra NASAs bildebibliotek, tatt av astronauter. Søket går på ord, så ikke alle bildene er nøyaktig herfra.", "From NASA's image library, taken by astronauts. The search is by words, so not every picture is exactly of this place.");
