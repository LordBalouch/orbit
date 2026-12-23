/* ORBIT level 4: «Fra Galileo til Gaia». How the picture of the Milky Way changed: Galileo saw it
   was stars (1610); Herschel counted stars and drew a flat «grindstone» with the Sun near the
   middle (1785); Shapley used globular clusters to put the centre far off in Sagittarius, in a
   galaxy far too big (1918); Kapteyn counted stars and got a small lens, again with the Sun near
   the middle (1922); Trumpler showed in 1930 that dust dims the distant stars, which is why
   counting had fooled them; and Gaia (from 2013) maps nearly two billion stars. Each model is
   drawn from the side at the same scale, with today's Milky Way dashed behind. The sizes of the
   old models are rough. */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
type Two = [string, string];

interface Model {
  year: number;
  who: string;
  /** Width and thickness in light-years, and the Sun's distance from the middle; 0 if none. */
  wide: number;
  thick: number;
  sun: number;
  about: Two;
}

export const MODELS: Model[] = [
  {
    year: 1610,
    who: "Galileo Galilei",
    wide: 0,
    thick: 0,
    sun: 0,
    about: [
      "Med sin første kikkert så Galileo at det lyse båndet på himmelen var utallige svake stjerner. Hvor langt de gikk, ante ingen.",
      "With his first telescope Galileo saw that the bright band in the sky was countless faint stars. How far they went, nobody knew.",
    ],
  },
  {
    year: 1785,
    who: "William Herschel",
    wide: 7300,
    thick: 1300,
    sun: 300,
    about: [
      "Herschel og søsteren Caroline talte stjerner i 683 retninger. De fikk en flat «slipestein» med Sola nær midten. De trodde de så helt ut til kanten.",
      "Herschel and his sister Caroline counted stars in 683 directions. They got a flat «grindstone» with the Sun near the middle. They thought they could see all the way to the edge.",
    ],
  },
  {
    year: 1918,
    who: "Harlow Shapley",
    wide: 300_000,
    thick: 30_000,
    sun: 50_000,
    about: [
      "Shapley målte avstanden til kulehopene og så at de samlet seg rundt et punkt langt unna i Skytten. Der måtte sentrum være. Sola var flyttet ut av midten, men galaksen hans ble tre ganger for stor.",
      "Shapley measured the distances to the globular clusters and saw that they gathered round a point far off in Sagittarius. The centre had to be there. The Sun was moved out of the middle, but his galaxy came out three times too big.",
    ],
  },
  {
    year: 1922,
    who: "Jacobus Kapteyn",
    wide: 40_000,
    thick: 7000,
    sun: 2000,
    about: [
      "Kapteyn talte stjerner med fotografiske plater og fikk en liten linse med Sola nesten midt i. Det stemte ikke med Shapley. Ingen visste ennå at støvet lurte dem begge.",
      "Kapteyn counted stars on photographic plates and got a small lens with the Sun almost in the middle. It did not match Shapley. Nobody knew yet that the dust fooled them both.",
    ],
  },
  {
    year: 1930,
    who: "Robert Trumpler",
    wide: 100_000,
    thick: 2000,
    sun: 26_000,
    about: [
      "Trumpler så at fjerne stjernehoper var svakere enn de skulle være. Støv mellom stjernene sluker lyset, så stjernetellerne så bare nærmeste del. Sola havnet langt ute, men ikke så langt som Shapley trodde.",
      "Trumpler saw that distant star clusters were fainter than they should be. Dust between the stars swallows the light, so the star counters only saw the nearest part. The Sun ended up far out, but not as far as Shapley thought.",
    ],
  },
  {
    year: 2025,
    who: "Gaia",
    wide: 100_000,
    thick: 1000,
    sun: 26_700,
    about: [
      "Gaia har målt posisjon og fart for nesten to milliarder stjerner. Skiva er bøyd i kantene og blir tykkere utover, midten har en bjelke, og Sola ligger 26 700 lysår fra sentrum.",
      "Gaia has measured the position and speed of nearly two billion stars. The disk is bent at the edges and grows thicker outwards, the middle has a bar, and the Sun lies 26,700 light-years from the centre.",
    ],
  },
];

const TODAY = MODELS[MODELS.length - 1];

function sideSvg(m: Model): string {
  const W = 300;
  const H = 120;
  const k = (W - 20) / 300_000;
  const cx = W / 2;
  const cy = H / 2;
  const today = `<ellipse cx="${cx}" cy="${cy}" rx="${(TODAY.wide / 2) * k}" ry="${Math.max(2, (TODAY.thick / 2) * k)}" class="mod-today"/>`;
  const shape =
    m.wide > 0
      ? `<ellipse cx="${cx}" cy="${cy}" rx="${Math.max(2, (m.wide / 2) * k)}" ry="${Math.max(1.5, (m.thick / 2) * k)}" class="mod-shape"/>
         <circle cx="${cx + m.sun * k}" cy="${cy}" r="3.5" class="mod-sun"/>
         <text x="${cx + m.sun * k}" y="${cy + 18}" text-anchor="middle" class="rc-tick">${tr("Sola", "the Sun")}</text>`
      : `<text x="${cx}" y="${cy + 4}" text-anchor="middle" class="rc-tick">${tr("Ingen ante hvor stor den var", "Nobody had any idea how big it was")}</text>`;
  return `<svg class="mod-side" viewBox="0 0 ${W} ${H}" role="img" aria-label="${tr("Melkeveien sett fra siden", "The Milky Way seen from the side")}">
    ${today}${shape}
    <text x="${W - 4}" y="${H - 6}" text-anchor="end" class="rc-tick">${tr("stiplet: Melkeveien i dag", "dashed: the Milky Way today")}</text></svg>`;
}

/** The part that changes with the buttons. */
export function modelOut(k: number): string {
  const m = MODELS[k];
  const rows =
    m.wide > 0
      ? `<table class="travel"><tr><td>${tr("Bredde", "Width")}</td><td>${fmt.format(m.wide)} ${tr("lysår", "light-years")}</td></tr>
         <tr><td>${tr("Sola fra midten", "The Sun from the middle")}</td><td>${fmt.format(m.sun)} ${tr("lysår", "light-years")}</td></tr></table>`
      : "";
  return `<div class="ir-name">${m.year} · ${m.who}</div>${sideSvg(m)}${rows}<p class="note">${tr(m.about[0], m.about[1])}</p>`;
}

/** The box. */
export function modelsHtml(k: number): string {
  return `<div class="kicker spaced">${tr("Fra Galileo til Gaia", "From Galileo to Gaia")}</div>
    <p class="muted">${tr(
      "Vi sitter inne i Melkeveien, så det tok over 300 år å finne formen og hvor vi er. Hver gang trodde noen at Sola var i midten.",
      "We sit inside the Milky Way, so it took over 300 years to find its shape and where we are. Again and again someone thought the Sun was in the middle.",
    )}</p>
    <div class="row life-presets">${MODELS.map((m, j) => `<button type="button" class="btn ghost" data-act="model" data-k="${j}" aria-pressed="${j === k}">${m.year}</button>`).join("")}</div>
    <div data-model-out>${modelOut(k)}</div>`;
}
