/* Eclipses and meteor showers. */

import { lonLat } from "../scene.ts";
import * as E from "../eclipses.ts";
import { tr, LOCALE } from "../../shared/language.ts";
import { closest, esc, nf } from "../format.ts";
import { hashGet, hashSet } from "../links.ts";
import type { App } from "../app.ts";

/** An eclipse chosen: which kind, and the row from eclipses.json. */
type EclipseChoice = { kind: "solar"; e: E.SolarEclipse } | { kind: "lunar"; e: E.LunarEclipse };
interface EclipseState {
  data: E.EclipseData | null;
  earth: { name: string; elements: number[] } | null;
  sel: EclipseChoice | null;
  loading: Promise<void> | null;
  showers: ReturnType<typeof E.nextShowers>;
}

const eclKey = (sel: EclipseChoice) => `${sel.kind}-${sel.e.time.slice(0, 10)}`;
const lit = (l: number) =>
  l > 0.7
    ? tr("sterkt måneskinn", "bright moonlight")
    : l > 0.35
      ? tr("halvmåne", "half moon")
      : tr("lite måne", "little moonlight");

export function createEclipses(app: App) {
  const { scene, state, panel } = app;
  /* The coming eclipses (NASA) and meteor showers (IMO), see earth/eclipses.ts. While one is shown, the
     globe runs on the eclipse's own clock and the satellites are hidden. */
  const ecl = new E.Eclipses(scene);
  const eo: EclipseState = { data: null, earth: null, sel: null, loading: null, showers: [] };
  function eclLoad() {
    eo.loading ??= Promise.all([
      fetch("data/earth/eclipses.json").then((r) => r.json() as Promise<E.EclipseData>),
      fetch("data/solar-system/planets.json").then(
        (r) => r.json() as Promise<{ name: string; elements: number[] }[]>,
      ),
    ]).then(([d, planets]) => {
      eo.data = d;
      eo.earth = planets.find((p) => p.name === "Earth") ?? null;
    });
    return eo.loading;
  }
  function eclFind(key: string | null): EclipseChoice | null {
    if (!key || !eo.data) return null;
    const [given, date] = key.split(/-(.+)/);
    const kind = ({ sol: "solar", maane: "lunar" } as Record<string, string>)[given] ?? given;
    if (kind !== "solar" && kind !== "lunar") return null;
    const list: (E.SolarEclipse | E.LunarEclipse)[] = eo.data[kind];
    const e = list.find((x) => x.time.slice(0, 10) === date);
    return e ? ({ kind, e } as EclipseChoice) : null;
  }
  // The next solar eclipse with a path, or the next lunar one if that comes first and is total.
  function eclDefault(): EclipseChoice | null {
    if (!eo.data) return null;
    const now = Date.now(),
      solar = eo.data.solar.find((e) => Date.parse(e.time) > now && e.path.length);
    if (solar) return { kind: "solar", e: solar };
    const lunar = eo.data.lunar.find((e) => Date.parse(e.time) > now);
    return lunar ? { kind: "lunar", e: lunar } : null;
  }
  async function enterEclipses() {
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Formørkelser og stjerneskudd", "Eclipses and shooting stars")}</div><p class="muted">${tr("Laster …", "Loading …")}</p>`;
    await eclLoad();
    if (state.mode !== "eclipses") return;
    if (eo.earth) eo.showers = E.nextShowers(eo.earth, Date.now(), 10);
    eclShow(eclFind(hashGet("eclipse")) || eclDefault(), app.ticks.first);
  }
  function leaveEclipses() {
    eo.sel = null;
    hashSet("eclipse", null);
  }
  // Where to look from: over the greatest eclipse (solar), or the point under the Moon (lunar).
  function eclWhere(sel: EclipseChoice): E.LonLat {
    const t = Date.parse(sel.e.time);
    if (sel.kind === "lunar") return E.underMoon(t);
    const path = E.pathOf(sel.e);
    if (!path.length) return [state.observer.lon, state.observer.lat];
    return path.reduce((a, b) => (Math.abs(b.ms - t) < Math.abs(a.ms - t) ? b : a)).c;
  }
  function eclShow(sel: EclipseChoice | null, fly = false) {
    if (!sel) return;
    eo.sel = sel;
    ecl.show(sel.e, sel.kind);
    hashSet("eclipse", eclKey(sel));
    if (fly) {
      const t = Date.parse(sel.e.time),
        at = eclWhere(sel);
      scene.setTime(t, E.gmstOf(t));
      scene.earth.updateMatrixWorld(true);
      scene.flyTo(scene.earth.localToWorld(lonLat(at[0], at[1])), 2.6, 1800);
      ecl.t0 = performance.now() - 7000 * (sel.kind === "lunar" ? 1 : 0);
    }
    eclPanel();
  }
  // What it looks like from where you are.
  function eclHere(sel: EclipseChoice) {
    const o = state.observer,
      where: E.LonLat = [o.lon, o.lat],
      name = esc(o.name);
    if (sel.kind === "lunar") {
      const up = E.distanceKm(E.underMoon(Date.parse(sel.e.time)), where) < (Math.PI / 2) * 6378;
      return up
        ? tr(
            `Månen er oppe i ${name} når formørkelsen er størst.`,
            `The Moon is up in ${name} when the eclipse is greatest.`,
          )
        : tr(
            `Månen er under horisonten i ${name} når formørkelsen er størst.`,
            `The Moon is below the horizon in ${name} when the eclipse is greatest.`,
          );
    }
    const path = E.pathOf(sel.e);
    if (!path.length)
      return tr(
        "Ingen steder ser den helt dekket: Månens skygge bommer på jorda.",
        "Nowhere sees it fully covered: the Moon's shadow misses the Earth.",
      );
    const p = E.inPath(path, where);
    if (!p) return "";
    if (p.inside) return tr(`${name} ligger i stripen!`, `${name} is inside the path!`);
    return tr(
      `${name} er ${nf.format(Math.round(p.d / 10) * 10)} km fra midten av stripen.`,
      `${name} is ${nf.format(Math.round(p.d / 10) * 10)} km from the middle of the path.`,
    );
  }
  function eclPanel() {
    const sel = eo.sel;
    if (!eo.data || !sel || state.mode !== "eclipses") return;
    const now = Date.now(),
      e = sel.e,
      sun = sel.kind === "solar" ? sel.e : null,
      t = Date.parse(e.time),
      solar = sel.kind === "solar";
    const what = solar
      ? e.type === "T"
        ? tr("Total solformørkelse", "Total solar eclipse")
        : e.type === "A"
          ? tr("Ringformet solformørkelse", "Annular solar eclipse")
          : e.type === "H"
            ? tr("Hybrid solformørkelse", "Hybrid solar eclipse")
            : tr("Delvis solformørkelse", "Partial solar eclipse")
      : e.type === "T"
        ? tr("Total måneformørkelse", "Total lunar eclipse")
        : e.type === "P"
          ? tr("Delvis måneformørkelse", "Partial lunar eclipse")
          : tr("Halvskyggeformørkelse av Månen", "Penumbral lunar eclipse");
    const explain = solar
      ? {
          T: tr(
            "Månen dekker hele sola. I den smale stripen blir det mørkt midt på dagen, og koronaen kommer fram.",
            "The Moon covers the whole Sun. In the narrow path it goes dark in the middle of the day, and the corona comes out.",
          ),
          A: tr(
            "Månen er for langt unna til å dekke hele sola, så en ring av sollys er igjen rundt den.",
            "The Moon is too far away to cover the whole Sun, so a ring of sunlight is left round it.",
          ),
          H: tr(
            "Ringformet i hver ende av stripen og total på midten, fordi jorda er rund.",
            "Annular at each end of the path and total in the middle, because the Earth is round.",
          ),
          P: tr(
            "Bare halvskyggen treffer jorda: ingen steder ser sola helt dekket.",
            "Only the outer shadow touches the Earth: nowhere sees the Sun fully covered.",
          ),
        }[e.type]
      : {
          T: tr(
            "Hele Månen går inn i jordskyggen og blir kobberrød av sollys som er bøyd gjennom jordas atmosfære.",
            "The whole Moon goes into the Earth's shadow and turns copper red from sunlight bent through the Earth's air.",
          ),
          P: tr(
            "En del av Månen går inn i jordskyggen.",
            "Part of the Moon goes into the Earth's shadow.",
          ),
          N: tr(
            "Månen går bare gjennom halvskyggen og blir litt mørkere. Det er lett å ikke legge merke til.",
            "The Moon only passes through the outer shadow and darkens a little. It is easy to miss.",
          ),
        }[e.type];
    const sols = eo.data.solar.filter((x) => Date.parse(x.time) > now - 86400e3).slice(0, 10),
      moons = eo.data.lunar.filter((x) => Date.parse(x.time) > now - 86400e3).slice(0, 8);
    const item = (kind: E.EclipseKind, x: E.SolarEclipse | E.LunarEclipse) => {
      const on = sel.e === x;
      const ty = kind === "solar" ? E.SOLAR_TYPE[x.type] : E.LUNAR_TYPE[x.type];
      const where = E.places(("central" in x && x.central) || x.seen);
      return `<li><button type="button" data-ecl="${kind}-${x.time.slice(0, 10)}" aria-pressed="${on}"><span>${E.dateText(Date.parse(x.time))} <em class="muted">${esc(ty)}</em></span><small>${esc(where)}</small></button></li>`;
    };
    const showers = eo.showers
      .map(
        (s) =>
          `<li><div class="li"><span>${esc(s.name)} <em class="muted">${E.dateText(s.peak)}</em></span><small>${tr(`opptil ${nf.format(s.zhr)} i timen`, `up to ${nf.format(s.zhr)} an hour`)} · ${lit(s.lit)} (${Math.round(s.lit * 100)} %) · ${tr("fra", "from")} ${esc(s.parent)}</small></div></li>`,
      )
      .join("");
    panel.hidden = false;
    panel.innerHTML = `<div class="kicker">${tr("Formørkelser og stjerneskudd", "Eclipses and shooting stars")}</div><h2>${what}</h2>
      <div class="live"><div><span>${tr("Dato", "Date")}</span><b>${E.dateText(t)}</b></div><div><span>${tr("Størst", "Greatest")}</span><b>${e.time.slice(11, 16)} UTC</b></div><div><span>${solar ? tr("Lengst", "Longest") : "Magnitude"}</span><b>${solar ? (sun?.duration ? sun?.duration.replace(/^0/, "") : "–") : new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(e.magnitude)}</b></div></div>
      <p>${esc(explain)} <b>${eclHere(sel)}</b></p>
      <p class="muted">${solar ? (sun?.central ? `${tr("Stripen går over", "The path crosses")} ${esc(E.places(sun?.central))}. ` : "") + `${tr("Delvis sett fra", "Partly seen from")} ${esc(E.places(e.seen))}.` : `${tr("Synlig fra", "Visible from")} ${esc(E.places(e.seen))}.`}</p>
      <div class="kicker" style="margin-top:12px">${tr("Solformørkelser", "Solar eclipses")}</div>
      <ul class="list stack">${sols.map((x) => item("solar", x)).join("")}</ul>
      <div class="kicker" style="margin-top:12px">${tr("Måneformørkelser", "Lunar eclipses")}</div>
      <ul class="list stack">${moons.map((x) => item("lunar", x)).join("")}</ul>
      <div class="kicker" style="margin-top:12px">${tr("Stjerneskudd: de neste meteorsvermene", "Shooting stars: the next meteor showers")}</div>
      <ul class="list stack">${showers}</ul>
      <p class="note">${tr("Formørkelsene er fra NASA (Fred Espenak). Kloden går på formørkelsens egen klokke, og den svake skiven rundt skyggen er omtrent der sola er delvis dekket. Meteorsvermene er fra International Meteor Organization; tallet i timen er under en mørk himmel med radianten rett over deg, så regn med færre. Månen tar de svake.", "The eclipses are from NASA (Fred Espenak). The globe runs on the eclipse's own clock, and the faint disc round the shadow is roughly where the Sun is partly covered. The meteor showers are from the International Meteor Organization; the hourly number is for a dark sky with the radiant straight overhead, so expect fewer. The Moon washes out the faint ones.")}</p>`;
  }
  panel.addEventListener("click", (e) => {
    const b = closest(e, "[data-ecl]");
    if (b && state.mode === "eclipses") eclShow(eclFind(b.dataset.ecl ?? null), true);
  });
  return {
    ecl,
    setVisible: (on: boolean) => ecl.setVisible(on),
    /** Each frame while shown; gives the eclipse's own clock. */
    frame: (now: number) => ecl.frame(now),
    eo,
    enter: enterEclipses,
    leave: leaveEclipses,
    show: eclShow,
    panel: eclPanel,
  };
}
