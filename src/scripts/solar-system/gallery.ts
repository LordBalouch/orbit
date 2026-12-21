/* ORBIT, level 2: pictures and films of a world from NASA's image and video library, asked
   for live when its panel opens. Each world has a search that finds the spacecraft pictures
   rather than people or drawings; illustrations and artists' impressions are left out. A tap
   opens the picture or film at NASA. */

import { escapeHtml as esc } from "../shared/explorer.ts";
import { tr } from "../shared/language.ts";

const API = "https://images-api.nasa.gov/search";
/** The search for each world (English name). Others search by name. */
const QUERY: Record<string, string> = {
  Sun: "Solar Dynamics Observatory sun",
  Mercury: "MESSENGER Mercury",
  Venus: "Venus Magellan",
  Earth: "Earth from space",
  Moon: "Lunar Reconnaissance Orbiter Moon",
  Mars: "Mars HiRISE",
  Jupiter: "Juno Jupiter",
  Saturn: "Cassini Saturn",
  Uranus: "Uranus",
  Neptune: "Neptune Voyager",
  Pluto: "New Horizons Pluto",
  Charon: "Charon New Horizons",
  Io: "Io Galileo",
  Europa: "Europa Galileo",
  Ganymede: "Ganymede Juno",
  Callisto: "Callisto Galileo",
  Titan: "Titan Cassini",
  Enceladus: "Enceladus Cassini",
  Triton: "Triton Voyager",
  Ceres: "Dawn Ceres",
  Phobos: "Phobos Mars",
};
/** Drawings, diagrams and people rather than pictures of the world. */
const SKIP =
  /illustrat|artist|concept|animation|diagram|graph|chart|\bmodel\b|team|engineer|logo|poster|infographic|render|simulat|rocket|launch|press|briefing|award|\bplans?\b|results|^KSC-|^JSC/i;

interface Found {
  id: string;
  title: string;
  /** Picture or video still. */
  thumb: string;
}
interface Item {
  data?: { nasa_id?: string; title?: string; description?: string }[];
  links?: { href?: string; render?: string }[];
}

/** The first n that look like pictures of the world, each once. */
export function pickItems(items: readonly Item[], n: number): Found[] {
  const out: Found[] = [];
  const seen = new Set<string>();
  for (const it of items) {
    const d = it.data?.[0];
    const href = it.links?.find((l) => l.render === "image" || !l.render)?.href;
    if (!d?.nasa_id || !d.title || !href) continue;
    if (SKIP.test(d.title) || SKIP.test((d.description ?? "").slice(0, 200))) continue;
    const key = d.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: d.nasa_id, title: d.title, thumb: href });
    if (out.length === n) break;
  }
  return out;
}

/** A sharper picture for the grid than the tiny thumbnail, when the library has one. */
export const sharper = (href: string): string => href.replace(/~thumb\.jpg$/, "~small.jpg");

const link = (f: Found) =>
  `<a href="https://images.nasa.gov/details/${encodeURIComponent(f.id)}" target="_blank" rel="noopener" title="${esc(f.title)}">`;

export class Gallery {
  private readonly got = new Map<string, { images: Found[]; videos: Found[] } | null>();
  private readonly changed: () => void;

  constructor(changed: () => void) {
    this.changed = changed;
  }

  private load(world: string): void {
    if (this.got.has(world)) return;
    this.got.set(world, null);
    const q = encodeURIComponent(QUERY[world] ?? world);
    const ask = (type: string, n: number) =>
      fetch(`${API}?q=${q}&media_type=${type}&page_size=60`)
        .then((r) => r.json() as Promise<{ collection: { items: Item[] } }>)
        .then((d) => pickItems(d.collection.items, n))
        .catch(() => [] as Found[]);
    void Promise.all([ask("image", 9), ask("video", 3)]).then(([images, videos]) => {
      this.got.set(world, { images, videos });
      this.changed();
    });
  }

  /** Fill #gallery (data-world) in the panel, fetching the first time. */
  fill(): void {
    const box = document.querySelector<HTMLElement>("#gallery");
    const world = box?.dataset.world;
    if (!box || !world) return;
    this.load(world);
    const g = this.got.get(world);
    const head = `<div class="kicker" style="margin-top:14px">${tr("Bilder og film fra NASA", "Pictures and films from NASA")}</div>`;
    if (!g) {
      box.innerHTML = `${head}<p class="note">${tr("Henter …", "Fetching …")}</p>`;
      return;
    }
    if (!g.images.length && !g.videos.length) {
      box.innerHTML = "";
      return;
    }
    const images = g.images
      .map(
        (f) =>
          `${link(f)}<img src="${esc(sharper(f.thumb))}" data-fallback="${esc(f.thumb)}" alt="${esc(f.title)}" loading="lazy"><span>${esc(f.title)}</span></a>`,
      )
      .join("");
    const videos = g.videos
      .map(
        (f) =>
          `<li>${link(f)}<img src="${esc(f.thumb)}" alt="" loading="lazy"><span>▶ ${esc(f.title)}</span></a></li>`,
      )
      .join("");
    box.innerHTML = `${head}<div class="mars-photos">${images}</div>
      ${videos ? `<ul class="gallery-videos">${videos}</ul>` : ""}
      <p class="note">${tr(
        "Fra NASA Image and Video Library, hentet nå. Trykk for å se bildet stort eller filmen hos NASA.",
        "From the NASA Image and Video Library, fetched now. Tap to see the picture large or the film at NASA.",
      )}</p>`;
    // A picture without a sharper copy falls back to the thumbnail.
    box.querySelectorAll<HTMLImageElement>("img[data-fallback]").forEach((img) =>
      img.addEventListener(
        "error",
        () => {
          if (img.src !== img.dataset.fallback) img.src = img.dataset.fallback!;
        },
        { once: true },
      ),
    );
  }
}
