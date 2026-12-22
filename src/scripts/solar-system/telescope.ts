/* ORBIT, level 2: a planet as it looks through an eyepiece right now. The size is the true
   angle it fills seen from the Earth, the lit part is its phase, Saturn's rings lean as they
   do this year, and the moons stand where they are, the faint ones only in the larger
   instruments. North is up and east to the left, as the sky looks to the eye. */

import { LOCALE, tr } from "../shared/language.ts";
import type { Vector } from "./kepler.ts";

const ARCSEC = 206264.806;
const DEG = 180 / Math.PI;
/** The full Moon's width seen from the Earth (seconds of arc). */
const FULL_MOON = 1865;

interface Scope {
  no: string;
  en: string;
  mag: number;
  /** The width of sky seen (degrees). */
  field: number;
  /** The faintest moon it shows (rough magnitude). To the eye even Ganymede, bright enough
      alone, is lost in the planet's glare. */
  faint: number;
}

const SCOPES: readonly Scope[] = [
  { no: "Øyet", en: "Naked eye", mag: 1, field: 8, faint: 0 },
  { no: "Kikkert 10×", en: "Binoculars 10×", mag: 10, field: 5, faint: 9 },
  { no: "Lite teleskop 100×", en: "Small telescope 100×", mag: 100, field: 0.5, faint: 12 },
  { no: "Stort teleskop 300×", en: "Large telescope 300×", mag: 300, field: 0.17, faint: 14 },
];

interface MoonIn {
  name: string;
  /** Relative to the planet (ecliptic, AU). */
  rel: Vector;
  rKm: number;
}

interface MoonOut {
  name: string;
  /** On the sky from the planet, seconds of arc: x to the right (west), y down (south). */
  x: number;
  y: number;
  /** Width (seconds of arc), and a rough magnitude. */
  size: number;
  mag: number;
  /** Behind the planet's disc. */
  hidden: boolean;
}

interface Sky {
  /** Width of the disc (seconds of arc). */
  size: number;
  /** Lit fraction of the disc, and which way the lit limb faces (radians, screen). */
  lit: number;
  toward: number;
  /** Cosine of the phase angle: 1 full, −1 new. */
  cosPhase: number;
  /** Degrees from the Sun in the sky. */
  elongation: number;
  /** The rings' tilt to us (degrees, 0 edge on), the way the pole points (radians, screen),
      and whether we see the north face. */
  ring: { tilt: number; pole: number; north: boolean } | null;
  moons: MoonOut[];
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vector): Vector => {
  const n = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};

/** The planet at `planet` seen from the Earth at `earth` (heliocentric, AU). `pole` is the
    planet's north pole if it has rings worth drawing. */
export function skyView(
  planet: Vector,
  earth: Vector,
  rKm: number,
  pole: Vector | null,
  moons: readonly MoonIn[],
): Sky {
  const los: Vector = [planet[0] - earth[0], planet[1] - earth[1], planet[2] - earth[2]];
  const d = Math.hypot(los[0], los[1], los[2]);
  const u = unit(los);
  // Sky axes: north is the ecliptic pole across the line of sight, east the way longitude grows.
  const north = unit([-u[2] * u[0], -u[2] * u[1], 1 - u[2] * u[2]]);
  const east: Vector = [-u[1], u[0], 0];
  const e = unit(east);
  // On screen: east to the left, north up.
  const screen = (v: Vector): [number, number] => [-dot(v, e), -dot(v, north)];
  const sun = unit([-planet[0], -planet[1], -planet[2]]);
  const cosPhase = -dot(sun, u);
  const [sx, sy] = screen(sun);
  const toEarthSun = unit([-earth[0], -earth[1], -earth[2]]);
  const elongation = Math.acos(Math.max(-1, Math.min(1, dot(toEarthSun, u)))) * DEG;
  const size = ((2 * rKm) / (d * 149597870.7)) * ARCSEC;
  const ds = Math.hypot(planet[0], planet[1], planet[2]);
  let ring: Sky["ring"] = null;
  if (pole) {
    const [px, py] = screen(pole);
    ring = {
      tilt: Math.asin(Math.min(1, Math.abs(dot(pole, u)))) * DEG,
      pole: Math.atan2(py, px),
      north: dot(pole, u) < 0,
    };
  }
  return {
    size,
    lit: (1 + cosPhase) / 2,
    toward: Math.atan2(sy, sx),
    cosPhase,
    elongation,
    ring,
    moons: moons.map((m) => {
      const [x, y] = screen(m.rel);
      const ax = (x / d) * ARCSEC;
      const ay = (y / d) * ARCSEC;
      return {
        name: m.name,
        x: ax,
        y: ay,
        size: ((2 * m.rKm) / (d * 149597870.7)) * ARCSEC,
        // Brightness falls with the distances from the Sun and the Earth, and grows with size.
        mag: 15 + 5 * Math.log10(ds * d) - 5 * Math.log10(Math.max(1, m.rKm)),
        hidden: dot(m.rel, u) > 0 && Math.hypot(ax, ay) < size / 2,
      };
    }),
  };
}

const f1 = (x: number) => Math.round(x * 10) / 10;

/** The lit part of a disc of radius r whose lit limb faces +x. */
function litPath(r: number, cosPhase: number): string {
  const a = f1(r * Math.abs(cosPhase));
  // Gibbous: the terminator bulges away from the lit limb; crescent: towards it.
  const sweep = cosPhase >= 0 ? 1 : 0;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${a} ${r} 0 0 ${sweep} 0 ${-r}Z`;
}

const ellipse = (a: number, b: number) =>
  `M${-a} 0A${a} ${b} 0 1 0 ${a} 0A${a} ${b} 0 1 0 ${-a} 0Z`;

/** Saturn's rings, inner and outer edge, in planet radii. */
const RING = [74500 / 58232, 140220 / 58232];

/** The planet drawn with radius r: its lit part, and Saturn's rings behind and in front. */
function planetSvg(sky: Sky, r: number, color: string, id: string): string {
  const disc =
    sky.lit > 0.995 || r < 2
      ? `<circle r="${r}" fill="${color}"/>`
      : `<path d="${litPath(r, sky.cosPhase)}" fill="${color}" transform="rotate(${f1(sky.toward * DEG)})"/>`;
  if (!sky.ring || r < 2) return disc;
  const a = RING.map((k) => f1(r * k));
  const sin = Math.max(0.01, Math.sin(sky.ring.tilt / DEG));
  const band = `<path d="${ellipse(a[1], f1(a[1] * sin))}${ellipse(a[0], f1(a[0] * sin))}" fill="#d9c79a" fill-rule="evenodd" opacity="0.85"`;
  const rot = `transform="rotate(${f1(sky.ring.pole * DEG + 90)})"`;
  // Seen from the north the near half of the rings is the one away from the pole.
  const near = sky.ring.north ? 0 : -400;
  return `<g ${rot}>${band}/></g>${disc}<g ${rot}><clipPath id="${id}"><rect x="-400" y="${near}" width="800" height="400"/></clipPath>${band} clip-path="url(#${id})"/></g>`;
}

/** The view through scope `n`, a round field 220 px across. A planet too small to make out
    is shown again, enlarged, in a corner. */
export function eyepieceSvg(sky: Sky, n: number, color: string): string {
  const s = SCOPES[n];
  const R = 110;
  const px = R / ((s.field * 3600) / 2);
  const r = f1(Math.max(1.2, (sky.size / 2) * px));
  const big = sky.ring ? 12 : 22;
  const zoom = Math.round(big / r);
  const inset =
    s.mag > 1 && zoom >= 3
      ? `<g transform="translate(82 82)"><clipPath id="scope-lens"><circle r="34"/></clipPath><circle r="34" fill="#05070b" stroke="#3a4656"/><g clip-path="url(#scope-lens)">${planetSvg(sky, big, color, "scope-near2")}</g><text y="-40" text-anchor="middle" class="scope-dir">${tr("utsnitt", "detail")} ×${zoom}</text></g>`
      : "";
  const moons = sky.moons
    .filter((m) => !m.hidden && m.mag <= s.faint && Math.hypot(m.x, m.y) * px < R - 2)
    .map((m) => {
      const x = f1(m.x * px);
      const y = f1(m.y * px);
      const label =
        s.mag > 1 && m.size > 0.5
          ? `<text x="${x}" y="${f1(y + 11)}" text-anchor="middle">${m.name}</text>`
          : "";
      return `<circle cx="${x}" cy="${y}" r="${f1(Math.max(0.9, (m.size / 2) * px))}" fill="#e8e4da"><title>${m.name}</title></circle>${label}`;
    })
    .join("");
  return `<svg viewBox="-120 -120 240 240" class="scope-svg" role="img" aria-label="${tr(s.no, s.en)}">
    <circle r="${R}" fill="#05070b" stroke="#3a4656"/>
    <g>${planetSvg(sky, r, color, "scope-near")}${moons}</g>${inset}
    <text x="0" y="-98" text-anchor="middle" class="scope-dir">N</text>
    <text x="-100" y="4" text-anchor="middle" class="scope-dir">${tr("Ø", "E")}</text>
  </svg>`;
}

const nf0 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** How wide the planet looks magnified `mag` times, against the full Moon to the eye. */
function likeMoon(size: number, mag: number): string {
  const k = (size * mag) / FULL_MOON;
  if (k >= 1.15)
    return tr(`${nf1.format(k)} ganger så bred som`, `${nf1.format(k)} times as wide as`);
  if (k >= 0.85) return tr("like bred som", "as wide as");
  return tr(`1/${nf0.format(1 / k)} så bred som`, `1/${nf0.format(1 / k)} as wide as`);
}

/** The words under the view. */
export function scopeWords(name: string, sky: Sky, n: number): string {
  const s = SCOPES[n];
  const parts = [
    tr(
      `${name} er ${nf1.format(sky.size)}″ bred nå${sky.lit < 0.995 ? ` og ${nf0.format(sky.lit * 100)} % opplyst` : ""}.`,
      `${name} is ${nf1.format(sky.size)}″ wide now${sky.lit < 0.995 ? ` and ${nf0.format(sky.lit * 100)}% lit` : ""}.`,
    ),
    s.mag > 1
      ? tr(
          `Forstørret ${s.mag} ganger blir den ${likeMoon(sky.size, s.mag)} fullmånen er for øyet.`,
          `Magnified ${s.mag} times it looks ${likeMoon(sky.size, s.mag)} the full Moon does to the eye.`,
        )
      : tr("For øyet er den bare en lysende prikk.", "To the eye it is only a point of light."),
  ];
  if (sky.ring)
    parts.push(
      sky.ring.tilt < 3
        ? tr(
            `Ringene står nesten på kant mot oss (${nf1.format(sky.ring.tilt)}°) og er nesten borte.`,
            `The rings are almost edge on to us (${nf1.format(sky.ring.tilt)}°) and nearly vanish.`,
          )
        : tr(
            `Ringene heller ${nf0.format(sky.ring.tilt)}° mot oss.`,
            `The rings tilt ${nf0.format(sky.ring.tilt)}° towards us.`,
          ),
    );
  const seen = sky.moons.filter((m) => !m.hidden && m.mag <= s.faint).length;
  if (s.mag > 1 && sky.moons.length)
    parts.push(
      seen
        ? tr(`${seen} av månene er synlige her.`, `${seen} of the moons show here.`)
        : tr("Ingen av månene er synlige her.", "None of the moons show here."),
    );
  if (sky.elongation < 15)
    parts.push(
      tr(
        `Nå står den bare ${nf0.format(sky.elongation)}° fra sola og er vanskelig å se.`,
        `Right now it is only ${nf0.format(sky.elongation)}° from the Sun and hard to see.`,
      ),
    );
  return parts.join(" ");
}

/** The section «Gjennom kikkerten»: the instruments to pick, the view and the words. */
export function telescopeHtml(name: string, sky: Sky, n: number, color: string): string {
  const buttons = SCOPES.map(
    (s, i) =>
      `<button type="button" data-act="scope" data-n="${i}" aria-pressed="${i === n}">${tr(s.no, s.en)}</button>`,
  ).join("");
  return `<div class="kicker" style="margin-top:14px">${tr("Gjennom kikkerten", "Through the eyepiece")}</div>
    <p>${tr(
      `Slik ser ${name} ut akkurat nå, i ekte størrelse for hvert instrument. Nord er opp og øst til venstre, slik himmelen ser ut for øyet. Mange teleskoper snur bildet.`,
      `This is how ${name} looks right now, at its true size in each instrument. North is up and east to the left, as the sky looks to the eye. Many telescopes turn the picture round.`,
    )}</p>
    <div class="seg tabs" role="group">${buttons}</div>
    <div class="scope-box" data-scope>${scopeInner(name, sky, n, color)}</div>`;
}

/** The part that changes as time runs. */
export function scopeInner(name: string, sky: Sky, n: number, color: string): string {
  return `${eyepieceSvg(sky, n, color)}<p>${scopeWords(name, sky, n)}</p>`;
}
