/* ORBIT, level 2: Mars up close. The weather in Gale crater from Curiosity, the routes of the
   two rovers still driving as small maps, and their newest raw pictures, straight from NASA.
   The weather and the routes come from pipeline/mars.ts (public/data/mars.json, daily); the
   pictures are asked for live, since NASA's raw image lists allow it. */

import { escapeHtml as esc, facts } from "../shared/explorer.ts";
import { EN, LOCALE, tr } from "../shared/language.ts";
import type { MarsFile, MarsRoute } from "./data.ts";

type Rover = "curiosity" | "perseverance";
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const EARTH_PA = 101325;
/** Opportunity's record, which Perseverance has now passed. */
const OPPORTUNITY_KM = 45.16;

const SKY: Record<string, [string, string]> = {
  Sunny: ["Klart", "Clear"],
  Cloudy: ["Skyet", "Cloudy"],
  "Partly cloudy": ["Lettskyet", "Partly cloudy"],
  Dusty: ["Støvete", "Dusty"],
};
const SEASONS_N = [
  ["vår", "spring"],
  ["sommer", "summer"],
  ["høst", "autumn"],
  ["vinter", "winter"],
] as const;

/** The season on each half of Mars from Ls, the Sun's longitude seen from Mars. */
export function season(ls: number): string {
  const n = Math.floor((((ls % 360) + 360) % 360) / 90);
  const north = SEASONS_N[n];
  const south = SEASONS_N[(n + 2) % 4];
  return tr(
    `${north[0]} i nord, ${south[0]} i sør`,
    `${north[1]} in the north, ${south[1]} in the south`,
  );
}

/** A route fitted into a w × h box, north up, with the same scale both ways. */
export function fitRoute(points: readonly (readonly number[])[], w: number, h: number, pad = 10) {
  const lat0 = (points.reduce((s, p) => s + p[1], 0) / points.length) * (Math.PI / 180);
  const xs = points.map((p) => p[0] * Math.cos(lat0));
  const ys = points.map((p) => -p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((w - 2 * pad) / (x1 - x0 || 1), (h - 2 * pad) / (y1 - y0 || 1));
  const ox = (w - (x1 - x0) * scale) / 2;
  const oy = (h - (y1 - y0) * scale) / 2;
  // Pixels per km: one degree is 59.16 km on Mars.
  const perKm = scale / ((Math.PI / 180) * 3389.5);
  return {
    xy: xs.map((x, k) => [ox + (x - x0) * scale, oy + (ys[k] - y0) * scale] as const),
    perKm,
  };
}

/** A label beside a point, on the left of it near the right edge. */
const label = (x: number, y: number, text: string, cls: string, w: number) =>
  x > w - 60
    ? `<text x="${(x - 8).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="${cls}">${text}</text>`
    : `<text x="${(x + 8).toFixed(1)}" y="${(y + 4).toFixed(1)}" class="${cls}">${text}</text>`;

function routeSvg(r: MarsRoute): string {
  const W = 300;
  const H = 190;
  const { xy, perKm } = fitRoute(r.points, W, H);
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [sx, sy] = xy[0];
  const [ex, ey] = xy[xy.length - 1];
  const km = [0.5, 1, 2, 5, 10].find((k) => k * perKm > 50) ?? 10;
  const bar = km * perKm;
  return `<svg class="mars-route" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Kart over ruta", "Map of the route")}">
    <polyline points="${line}" />
    <circle class="start" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4" />
    <circle class="now" cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="5" />
    ${label(sx, sy, tr("landet", "landed"), "", W)}
    ${label(ex, ey, tr("nå", "now"), "now", W)}
    <line x1="10" y1="${H - 10}" x2="${(10 + bar).toFixed(1)}" y2="${H - 10}" />
    <text x="10" y="${H - 15}">${nf1.format(km)} km</text>
    <text x="${W - 10}" y="16" text-anchor="end">N ↑</text>
  </svg>`;
}

/** Two small charts of the last Mars year: the air pressure, and the day's coldest and warmest. */
function weatherSvg(rows: MarsFile["weather"]["sols"]): string {
  const W = 300;
  const H = 64;
  const n = rows.length;
  const x = (k: number) => ((k / Math.max(1, n - 1)) * (W - 4) + 2).toFixed(1);
  const scale = (vals: (number | null)[]) => {
    const v = vals.filter((a): a is number => a !== null);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    return { lo, hi, y: (a: number) => (H - 4 - ((a - lo) / (hi - lo || 1)) * (H - 8)).toFixed(1) };
  };
  const p = scale(rows.map((r) => r[4]));
  const t = scale(rows.flatMap((r) => [r[2], r[3]]));
  const path = (pick: (r: (typeof rows)[number]) => number | null, y: (a: number) => string) => {
    let d = "";
    let pen = false;
    rows.forEach((r, k) => {
      const v = pick(r);
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(k)},${y(v)}`;
      pen = true;
    });
    return d;
  };
  return `<div class="mars-chart"><b>${tr("Lufttrykket", "Air pressure")}</b> <small>${nf.format(p.lo)}–${nf.format(p.hi)} Pa</small>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path class="pressure" d="${path((r) => r[4], p.y)}" /></svg></div>
    <div class="mars-chart"><b>${tr("Kaldest og varmest", "Coldest and warmest")}</b> <small>${nf.format(t.lo)} ${tr("til", "to")} ${nf.format(t.hi)} °C</small>
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path class="tmax" d="${path((r) => r[3], t.y)}" /><path class="tmin" d="${path((r) => r[2], t.y)}" /></svg></div>
    <p class="note">${tr(
      `De siste ${nf.format(n)} solene, omtrent ett marsår. Trykket stiger og synker med årstidene: om vinteren på en av polene fryser en del av lufta, som er mest karbondioksid, til tørris der, og om våren kommer den tilbake.`,
      `The last ${nf.format(n)} sols, about one Mars year. The pressure rises and falls with the seasons: in winter at one of the poles, part of the air, which is mostly carbon dioxide, freezes to dry ice there, and in spring it comes back.`,
    )}</p>`;
}

interface Photo {
  small: string;
  large: string;
  sol: number;
  camera: string;
}

const CAMERAS: Record<string, string> = {
  MCZ_LEFT: "Mastcam-Z",
  MCZ_RIGHT: "Mastcam-Z",
  SHERLOC_WATSON: "WATSON",
  SUPERCAM_RMI: "SuperCam",
  SKYCAM: "SkyCam",
  MAST_LEFT: "Mastcam",
  MAST_RIGHT: "Mastcam",
  MAHLI: "MAHLI",
  CHEMCAM_RMI: "ChemCam",
};
const cameraName = (id: string) =>
  CAMERAS[id] ??
  (id.includes("NAV")
    ? "Navcam"
    : id.includes("HAZ")
      ? "Hazcam"
      : id.replace(/_/g, " ").toLowerCase());

async function newestPhotos(rover: Rover): Promise<Photo[]> {
  if (rover === "perseverance") {
    const r = await fetch(
      "https://mars.nasa.gov/rss/api/?feed=raw_images&category=mars2020&feedtype=json&num=100&page=0&order=sol+desc",
    );
    const d = (await r.json()) as {
      images: {
        sol: number;
        sample_type: string;
        extended: { dimension?: string };
        camera: { instrument: string };
        image_files: { small: string; large: string };
      }[];
    };
    return (
      d.images
        // Whole frames only: the small cut-outs are mostly stars and moons in the night sky.
        .filter(
          (i) =>
            i.sample_type === "Full" &&
            i.camera.instrument !== "SKYCAM" &&
            Number(/\((\d+),/.exec(i.extended.dimension ?? "")?.[1] ?? 0) >= 1200,
        )
        .map((i) => ({
          small: i.image_files.small,
          large: i.image_files.large,
          sol: i.sol,
          camera: cameraName(i.camera.instrument),
        }))
    );
  }
  const r = await fetch(
    "https://mars.nasa.gov/api/v1/raw_image_items/?order=sol%20desc&per_page=100&page=0&condition_1=msl:mission",
  );
  const d = (await r.json()) as {
    items: {
      sol: number;
      is_thumbnail: boolean;
      instrument: string;
      https_url: string;
      extended: { sample_type?: string };
    }[];
  };
  return d.items
    .filter((i) => !i.is_thumbnail && i.extended.sample_type === "full")
    .map((i) => ({
      small: i.https_url,
      large: i.https_url,
      sol: i.sol,
      camera: cameraName(i.instrument),
    }));
}

/** The cameras that show the landscape first. */
const RANK = ["Navcam", "Mastcam-Z", "Mastcam", "Hazcam", "MAHLI", "WATSON", "ChemCam", "SuperCam"];
const rank = (camera: string) => {
  const k = RANK.indexOf(camera);
  return k < 0 ? RANK.length : k;
};

/** One of each camera first, landscape cameras before close-ups, so the six are not all alike. */
export function pickPhotos<T extends { camera: string }>(found: readonly T[], n = 6): T[] {
  const all = [...found].sort((a, b) => rank(a.camera) - rank(b.camera));
  const out: T[] = [];
  const seen = new Set<string>();
  for (const p of all)
    if (!seen.has(p.camera) && out.length < n) {
      seen.add(p.camera);
      out.push(p);
    }
  for (const p of all) if (out.length < n && !out.includes(p)) out.push(p);
  return out;
}

export class MarsNow {
  private data: MarsFile | null = null;
  private asked = false;
  private photos = new Map<Rover, Photo[] | "failed">();

  private readonly changed: () => void;

  constructor(changed: () => void) {
    this.changed = changed;
  }

  private load(): void {
    if (this.asked) return;
    this.asked = true;
    fetch("data/mars.json")
      .then((r) => (r.ok ? (r.json() as Promise<MarsFile>) : null))
      .then((d) => {
        this.data = d;
        this.changed();
      })
      .catch(() => {});
  }

  /** Fills the Mars boxes in the panel, wherever they are. */
  fill(): void {
    const weather = document.querySelector("#mars-weather");
    const route = document.querySelector<HTMLElement>("#mars-route");
    if (!weather && !route) return;
    this.load();
    if (weather) weather.innerHTML = this.weatherHtml();
    if (route) {
      const rover = route.dataset.rover as Rover;
      route.innerHTML = this.routeHtml(rover) + this.photosHtml(rover);
    }
  }

  private weatherHtml(): string {
    const head = `<div class="kicker" style="margin-top:14px">${tr("Været i Gale-krateret", "The weather in Gale crater")}</div>`;
    if (!this.data)
      return `${head}<p class="note">${tr("Henter været …", "Fetching the weather …")}</p>`;
    const w = this.data.weather.latest;
    const L = EN ? 1 : 0;
    const date = new Date(`${w.date}T12:00:00Z`).toLocaleDateString(LOCALE, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const temp = (a: number | null, b: number | null) =>
      a === null || b === null ? "–" : `${nf.format(a)} / ${nf.format(b)} °C`;
    return `${head}<div class="live"><div><span>${tr("Lufta", "The air")}</span><b>${temp(w.min, w.max)}</b></div><div><span>${tr("Bakken", "The ground")}</span><b>${temp(w.groundMin, w.groundMax)}</b></div><div><span>${tr("Trykket", "Pressure")}</span><b>${w.pressure === null ? "–" : `${nf.format(w.pressure)} Pa`}</b></div></div>
      ${facts([
        [tr("Målt", "Measured"), `${tr("sol", "sol")} ${nf.format(w.sol)} · ${date}`],
        w.ls === null
          ? null
          : [tr("Årstiden", "Season"), `Ls ${nf.format(w.ls)}° · ${season(w.ls)}`],
        w.sky ? [tr("Himmelen", "The sky"), SKY[w.sky]?.[L] ?? w.sky] : null,
        w.sunrise && w.sunset
          ? [tr("Sola opp og ned", "Sunrise and sunset"), `${w.sunrise} – ${w.sunset}`]
          : null,
        w.pressure === null
          ? null
          : [
              tr("Trykket mot jorda", "Pressure against Earth's"),
              tr(
                `${nf1.format((w.pressure / EARTH_PA) * 100)} % av trykket ved havet på jorda`,
                `${nf1.format((w.pressure / EARTH_PA) * 100)} % of the pressure at sea level on Earth`,
              ),
            ],
        [
          tr("Kilde", "Source"),
          tr(
            "REMS på Curiosity (CAB, Spania, via NASA)",
            "REMS on Curiosity (CAB, Spain, via NASA)",
          ),
        ],
      ])}
      ${weatherSvg(this.data.weather.sols)}
      <p class="note">${tr(
        "Den siste målingen NASA har lagt ut; stasjonen sender ikke hver dag. Klokkeslettene er lokal soltid i krateret. Perseverance har også en værstasjon, men NASA har ikke lagt ut tallene derfra siden 2024.",
        "The newest measurement NASA has published; the station does not send every day. The times are local solar time in the crater. Perseverance has a weather station too, but NASA has not published its numbers since 2024.",
      )}</p>`;
  }

  private routeHtml(rover: Rover): string {
    const head = `<div class="kicker" style="margin-top:14px">${tr("Ruta så langt", "The route so far")}</div>`;
    const r = this.data?.routes[rover];
    if (!r)
      return this.data
        ? ""
        : `${head}<p class="note">${tr("Henter ruta …", "Fetching the route …")}</p>`;
    const z0 = r.points[0][2];
    const z1 = r.points[r.points.length - 1][2];
    return `${head}${routeSvg(r)}${facts([
      [tr("Kjørt", "Driven"), `${nf1.format(r.km)} km`],
      [
        tr("Høyden", "Height"),
        tr(
          `${nf.format(z0)} m da den landet, ${nf.format(z1)} m nå (${z1 >= z0 ? "+" : ""}${nf.format(z1 - z0)} m)`,
          `${nf.format(z0)} m when it landed, ${nf.format(z1)} m now (${z1 >= z0 ? "+" : ""}${nf.format(z1 - z0)} m)`,
        ),
      ],
      r.sol === null
        ? null
        : [tr("Siste kjøring", "Last drive"), `${tr("sol", "sol")} ${nf.format(r.sol)}`],
    ])}${
      rover === "perseverance" && r.km > OPPORTUNITY_KM
        ? `<p class="note">${tr(
            `Perseverance har nå kjørt lenger enn Opportunity (${nf1.format(OPPORTUNITY_KM)} km), og ingen har kjørt lenger på en annen klode.`,
            `Perseverance has now driven further than Opportunity (${nf1.format(OPPORTUNITY_KM)} km), and nobody has driven further on another world.`,
          )}</p>`
        : ""
    }<p class="note">${tr("Høyden er målt mot middelnivået på Mars. Ruta er fra NASAs kart over kjøringene (MMGIS).", "The height is measured from the mean level of Mars. The route is from NASA's map of the drives (MMGIS).")}</p>`;
  }

  private photosHtml(rover: Rover): string {
    const head = `<div class="kicker" style="margin-top:14px">${tr("De ferskeste bildene", "The newest pictures")}</div>`;
    const got = this.photos.get(rover);
    if (got === undefined) {
      this.photos.set(rover, []);
      newestPhotos(rover)
        .then((all) => this.photos.set(rover, all.length ? pickPhotos(all) : "failed"))
        .catch(() => this.photos.set(rover, "failed"))
        .finally(() => this.fill());
    }
    if (got === "failed")
      return `${head}<p class="note">${tr("NASA svarte ikke. Prøv igjen senere.", "NASA did not answer. Try again later.")}</p>`;
    if (!got?.length)
      return `${head}<p class="note">${tr("Henter bildene …", "Fetching the pictures …")}</p>`;
    return `${head}<div class="mars-photos">${got
      .map(
        (p) =>
          `<a href="${esc(p.large)}" target="_blank" rel="noopener"><img src="${esc(p.small)}" loading="lazy" alt="${esc(`${p.camera}, sol ${p.sol}`)}"><span>${esc(p.camera)} · sol ${nf.format(p.sol)}</span></a>`,
      )
      .join("")}</div><p class="note">${tr(
      "Rå bilder rett fra roveren, slik de kom ned, uten fargejustering. Mange er i svart-hvitt. Trykk for et større bilde hos NASA.",
      "Raw pictures straight from the rover, as they came down, without colour correction. Many are black and white. Tap for a bigger picture at NASA.",
    )}</p>`;
  }
}
