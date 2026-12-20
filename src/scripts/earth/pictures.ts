/* ORBIT, level 1: pictures of the Earth taken from space, fetched straight from NASA (both are
   open and allow the browser to ask).
   - The whole Earth from DSCOVR, 1.5 million km away towards the Sun: NASA's EPIC camera takes
     about a dozen a day, each with the point it looks down on.
   - Photos astronauts have taken of a country, from NASA's image library. Only the crew photos
     are kept (ids such as iss040e071527, sts066-110-041 or SL3-33-156); the library's search
     is by words, so not every picture is exactly of that place. */
import { tr } from "../shared/language.ts";
import { dailyFile } from "./daily-file.ts";
import type { EpicFile, EpicRow } from "../../../pipeline/earth-now.ts";

const EPIC_URL = "https://epic.gsfc.nasa.gov/api/natural";

export interface EpicPicture {
  url: string;
  t: number;
  lat: number;
  lon: number;
  km: number | null;
}

interface CrewPhoto {
  id: string;
  title: string;
  year: string;
  thumb: string;
  page: string;
}

interface LibraryItem {
  data?: { nasa_id?: string; title?: string; date_created?: string }[];
  links?: { href?: string }[];
}

const json = <T>(r: Response, what: string) =>
  r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(`${what} ${r.status}`));

let epic: Promise<EpicPicture[]> | null = null;
/** The latest day of EPIC pictures, oldest first. */
export function epicDay(): Promise<EpicPicture[]> {
  // The daily job's copy, or EPIC itself when that is missing or old.
  epic ??= dailyFile<EpicFile>("epic.json")
    .then((file) => file?.pictures ?? fetch(EPIC_URL).then((r) => json<EpicRow[]>(r, "EPIC")))
    .then((list) =>
      list
        .map((e) => {
          const [y, m, day] = e.date.split(" ")[0].split("-");
          const p = e.dscovr_j2000_position;
          return {
            url: `https://epic.gsfc.nasa.gov/archive/natural/${y}/${m}/${day}/jpg/${e.image}.jpg`,
            t: Date.parse(`${e.date.replace(" ", "T")}Z`),
            lat: e.centroid_coordinates.lat,
            lon: e.centroid_coordinates.lon,
            km: p ? Math.hypot(p.x, p.y, p.z) : null,
          };
        })
        .sort((a, b) => a.t - b.t),
    );
  epic.catch(() => {
    epic = null;
  });
  return epic;
}

const CREW = /^(iss\d|sts|sl\d|as\d|ast|ISS|STS|SL\d)/i;
const photoCache = new Map<string, Promise<CrewPhoto[]>>();
/** Up to `max` crew photos for a place name. */
export function crewPhotos(name: string, max = 4): Promise<CrewPhoto[]> {
  let photos = photoCache.get(name);
  if (!photos) {
    const q = encodeURIComponent(`${name} earth observation`);
    photos = fetch(`https://images-api.nasa.gov/search?q=${q}&media_type=image`)
      .then((r) => json<{ collection: { items: LibraryItem[] } }>(r, "NASA"))
      .then((d) =>
        d.collection.items
          .map((it) => {
            const D = it.data?.[0] ?? {};
            const href = it.links?.[0]?.href ?? "";
            return {
              id: D.nasa_id ?? "",
              title: D.title ?? "",
              year: (D.date_created ?? "").slice(0, 4),
              thumb: href.replace("~medium", "~thumb"),
              page: `https://images.nasa.gov/details/${D.nasa_id}`,
            };
          })
          .filter((p) => CREW.test(p.id) && p.thumb)
          .slice(0, max),
      )
      .catch(() => {
        photoCache.delete(name);
        return [];
      });
    photoCache.set(name, photos);
  }
  return photos;
}

export const photosNote = (): string =>
  tr(
    "Fra NASAs bildebibliotek, tatt av astronauter. Søket går på ord, så ikke alle bildene er nøyaktig herfra.",
    "From NASA's image library, taken by astronauts. The search is by words, so not every picture is exactly of this place.",
  );
