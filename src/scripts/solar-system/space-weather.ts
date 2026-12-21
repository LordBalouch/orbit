/* ORBIT, level 2: the Sun as it is now. Today's sunspots on the globe, the solar wind as a
   spiral at the speed measured at L1 right now, and the coronal mass ejections of the last month
   on their way out through the planets, with where NASA's model says they arrive.

   The ejections and the picture come from pipeline/space-weather.ts (daily); the wind speed is
   asked of NOAA live; the section «Sola nå» is the same as on level 1 (earth/sun.ts). */

import { SunNow } from "../earth/sun.ts";
import { escapeHtml as esc } from "../shared/explorer.ts";
import { LOCALE, tr } from "../shared/language.ts";
import type { Cme, SpaceWeatherFile } from "./data.ts";

const AU_KM = 149597870.7;
/** The Sun turns once in 25.38 days at its equator (sidereal). */
const SPIN = (2 * Math.PI) / (25.38 * 86400);
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const when = (iso: string) =>
  new Date(iso).toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });

const kicker = (t: string) => `<div class="kicker" style="margin-top:14px">${t}</div>`;

/** How far out an ejection is at a time (ms), in AU, or null before it leaves or once far out. */
export function cmeDistance(c: Cme, ms: number, max = 8): number | null {
  const t = (ms - Date.parse(c.start)) / 1000;
  if (t < 0) return null;
  const r = (c.speed * t) / AU_KM;
  return r > max ? null : r;
}

/** An ejection's direction: Stonyhurst longitude counts from the Earth, positive west, which is
    the way the Earth moves round the Sun, so it adds to the Earth's ecliptic longitude. */
export function cmeDirection(c: Cme, earthLon: number): [number, number, number] {
  const l = earthLon + (c.lon * Math.PI) / 180;
  const b = (c.lat * Math.PI) / 180;
  return [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
}

/** How far the wind gets while the Sun turns one radian, in AU: the pitch of the spiral. */
export const windPitch = (kms: number): number => kms / SPIN / AU_KM;

export class SpaceWeather {
  data: SpaceWeatherFile | null = null;
  /** The solar wind's speed now, km/s (NOAA, at L1). */
  speed: number | null = null;
  wind = false;
  /** The ejection picked in the list, or -1. */
  focus = -1;
  readonly sun = new SunNow();
  private asked = false;
  private readonly changed: () => void;

  constructor(changed: () => void) {
    this.changed = changed;
  }

  load(): void {
    if (this.asked) return;
    this.asked = true;
    fetch("data/space-weather.json")
      .then((r) => (r.ok ? (r.json() as Promise<SpaceWeatherFile>) : null))
      .then((d) => {
        this.data = d;
        this.changed();
      })
      .catch(() => {});
    fetch("https://services.swpc.noaa.gov/products/summary/solar-wind-speed.json")
      .then((r) => r.json() as Promise<{ proton_speed: number }[]>)
      .then((rows) => {
        this.speed = rows[0]?.proton_speed ?? null;
        this.changed();
      })
      .catch(() => {});
  }

  /** The Sun's angle now, for the spiral. */
  turn(ms: number): number {
    return (SPIN * ms) / 1000;
  }

  /** The sections for the Sun's panel. */
  html(): string {
    const kms = this.speed ?? 400;
    const days = AU_KM / kms / 86400;
    const wind = `${kicker(tr("Solvinden", "The solar wind"))}
      <p>${
        this.speed === null
          ? tr("Henter farten fra NOAA …", "Fetching the speed from NOAA …")
          : tr(
              `Nå: <b>${nf.format(kms)} km/s</b>, målt av satellittene ved L1, 1,5 millioner km fra jorda mot sola. Med den farten bruker vinden ${nf1.format(days)} døgn fra sola til jorda.`,
              `Now: <b>${nf.format(kms)} km/s</b>, measured by the satellites at L1, 1.5 million km from Earth towards the Sun. At that speed the wind takes ${nf1.format(days)} days from the Sun to Earth.`,
            )
      }</p>
      <div class="row"><button type="button" class="btn" data-act="wind" data-dock aria-pressed="${this.wind}">${this.wind ? tr("Skjul solvinden", "Hide the solar wind") : tr("Vis solvinden", "Show the solar wind")}</button></div>
      <p class="note">${tr(
        "Vinden går rett ut fra sola, men sola snurrer under den (én gang på 25 døgn), så strømmene legger seg i en spiral, som vann fra en hageslange som snurres. Jo saktere vind, jo strammere spiral.",
        "The wind blows straight out from the Sun, but the Sun turns under it (once in 25 days), so the streams lie in a spiral, like water from a spinning garden hose. The slower the wind, the tighter the spiral.",
      )}</p>`;
    return `${this.sun.section()}${wind}${this.cmeHtml()}`;
  }

  private cmeHtml(): string {
    const head = kicker(tr("Koronamasseutbrudd", "Coronal mass ejections"));
    if (!this.data) return `${head}<p class="note">${tr("Henter …", "Fetching …")}</p>`;
    const all = this.data.cmes;
    const toEarth = all.filter((c) => c.earth).length;
    const rows = all
      .slice(-8)
      .reverse()
      .map((c) => {
        const j = all.indexOf(c);
        const earth = c.earth
          ? `<b class="cme-earth">${tr("Jorda", "Earth")} ${when(c.earth)}${c.glancing ? ` (${tr("streifer", "glancing")})` : ""}</b>`
          : tr("ikke mot jorda", "not towards Earth");
        const others = c.impacts
          .filter(([p]) => p !== "Earth")
          .map(([p, t]) => `${esc(p)} ${when(t)}`)
          .join(" · ");
        return `<li><button type="button" data-act="cme" data-j="${j}" aria-pressed="${j === this.focus}"><span><b>${when(c.start)}</b> · ${nf.format(c.speed)} km/s${c.source ? ` · ${esc(c.source)}` : ""}</span><small>${earth}${others ? `<br>${others}` : ""}</small></button></li>`;
      })
      .join("");
    return `${head}<p class="muted small">${tr(
      `${all.length} utbrudd de siste 30 dagene, ${toEarth} av dem mot jorda. De oransje skallene rundt sola er utbruddene på vei ut, i ekte retning, bredde og fart. Trykk på ett for å spole til det og se det gå.`,
      `${all.length} ejections in the last 30 days, ${toEarth} of them towards Earth. The orange shells round the Sun are the ejections on their way out, in their real direction, width and speed. Tap one to wind the clock to it and watch it go.`,
    )}</p><ul class="list cmes">${rows}</ul>
      <p class="note">${tr(
        "Ankomstene er NASAs modell (WSA-ENLIL) for jorda, planetene og romsondene. Et utbrudd som treffer jorda, kan gi nordlys et døgn eller to etter. Kilde: DONKI, NASA CCMC.",
        "The arrivals are NASA's model (WSA-ENLIL) for Earth, the planets and the spacecraft. An ejection that hits Earth can bring aurora a day or two later. Source: DONKI, NASA CCMC.",
      )}</p>`;
  }
}
