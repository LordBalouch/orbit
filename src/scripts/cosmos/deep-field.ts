/* ORBIT level 6: «Et sandkorn på armlengdes avstand». The Hubble Ultra Deep Field (2004) looked at
   11 square arcminutes of sky, a patch you could cover with a grain of sand held at arm's length,
   for a million seconds, and found some 10 000 galaxies. The sky holds 13 million such patches.
   The drawing: the full Moon, the field inside it to scale, and the field blown up, with a dot
   for each galaxy placed at random (not their real places). */

import { LOCALE, tr } from "../shared/language.ts";

const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** The field: square arcminutes, and galaxies found in it. */
const FIELD_ARCMIN2 = 11;
const FIELD_GALAXIES = 10000;
/** The whole sky in square arcminutes. */
const SKY_ARCMIN2 = 41252.96 * 3600;
/** The full Moon's diameter, arcminutes. */
const MOON = 31;
/** Arm's length, metres. */
const ARM = 0.7;

/** How many fields fill the sky. */
export const FIELDS_IN_SKY = SKY_ARCMIN2 / FIELD_ARCMIN2;
/** How many galaxies the whole sky holds, seen as deep as the field. */
export const GALAXIES_IN_SKY = FIELDS_IN_SKY * FIELD_GALAXIES;
/** The side of the field, arcminutes. */
export const FIELD_SIDE = Math.sqrt(FIELD_ARCMIN2);
/** What covers the field at arm's length, in millimetres. */
export const GRAIN_MM = ARM * 1000 * ((FIELD_SIDE / 60) * (Math.PI / 180));

function deepSvg(): string {
  const w = 300;
  const h = 150;
  // The Moon on the left, 120 px across, and the field to scale inside it.
  const moonR = 60;
  const cx = 72;
  const cy = 75;
  const side = (2 * moonR * FIELD_SIDE) / MOON;
  const fx = cx + 18;
  const fy = cy - 10;
  // The field blown up on the right.
  const bx = 170;
  const by = 15;
  const bs = 120;
  let seed = 5;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const dots: string[] = [];
  for (let k = 0; k < 500; k++) {
    const r = rnd() ** 3 * 2.2 + 0.4;
    const hue = 20 + rnd() * 200;
    dots.push(
      `<circle cx="${(bx + rnd() * bs).toFixed(1)}" cy="${(by + rnd() * bs).toFixed(1)}" r="${r.toFixed(2)}" fill="hsl(${hue.toFixed(0)},70%,75%)"/>`,
    );
  }
  return `<svg class="bh-deep" viewBox="0 0 ${w} ${h}" role="img" aria-label="${tr("Fullmånen, og Hubble Ultra Deep Field i riktig størrelse", "The full Moon, and the Hubble Ultra Deep Field to scale")}">
    <circle class="df-moon" cx="${cx}" cy="${cy}" r="${moonR}"/>
    <rect class="df-field" x="${fx}" y="${fy}" width="${side.toFixed(1)}" height="${side.toFixed(1)}"/>
    <line class="df-zoom" x1="${(fx + side).toFixed(1)}" y1="${fy}" x2="${bx}" y2="${by}"/>
    <line class="df-zoom" x1="${(fx + side).toFixed(1)}" y1="${(fy + side).toFixed(1)}" x2="${bx}" y2="${by + bs}"/>
    <rect class="df-box" x="${bx}" y="${by}" width="${bs}" height="${bs}"/>
    ${dots.join("")}
    <text class="df-tick" x="${cx}" y="${h - 2}">${tr("fullmånen", "the full Moon")}</text>
    <text class="df-tick" x="${bx + bs / 2}" y="${h - 2}">${tr("feltet, forstørret", "the field, enlarged")}</text>
  </svg>`;
}

/** The box in the overview. */
export function deepFieldHtml(): string {
  return `<div class="kicker spaced">${tr("Et sandkorn på armlengdes avstand", "A grain of sand at arm's length")}</div>
    <p class="muted">${tr(
      `I 2003–2004 så Hubble på en bit av himmelen i Ovnen (Fornax) der det nesten ikke er stjerner, i til sammen en million sekunder. Biten er ${fmt1.format(FIELD_SIDE)} bueminutter på hver side, rundt en tidel av bredden til fullmånen. Et sandkorn på ${fmt1.format(GRAIN_MM)} mm holdt på armlengdes avstand dekker den. Likevel var det rundt ${fmt.format(FIELD_GALAXIES)} galakser der.`,
      `In 2003–2004 Hubble looked at a patch of sky in Fornax with almost no stars, for a million seconds in all. The patch is ${fmt1.format(FIELD_SIDE)} arcminutes on each side, about a tenth of the width of the full Moon. A ${fmt1.format(GRAIN_MM)} mm grain of sand held at arm's length covers it. Yet there were some ${fmt.format(FIELD_GALAXIES)} galaxies in it.`,
    )}</p>
    ${deepSvg()}
    <table class="travel">
      <tr><td>${tr("Slike felt på hele himmelen", "Such fields on the whole sky")}</td><td><b>${fmt1.format(FIELDS_IN_SKY / 1e6)} ${tr("millioner", "million")}</b></td></tr>
      <tr><td>${tr("Galakser på hele himmelen, like dypt", "Galaxies on the whole sky, as deep")}</td><td><b>${tr("rundt", "about")} ${fmt.format(Math.round(GALAXIES_IN_SKY / 1e10) * 10)} ${tr("milliarder", "billion")}</b></td></tr>
    </table>
    <p class="note">${tr(
      "Prikkene i det forstørrede feltet står tilfeldig, de er ikke de ekte galaksene. Med de svakeste galaksene vi ikke ser, regnet Conselice mfl. (2016) seg fram til rundt 2 billioner, men målinger av hvor mørk himmelen er fra New Horizons, langt ute i solsystemet (Lauer mfl. 2021), tyder på at det er færre. Hubble Ultra Deep Field, Beckwith mfl. 2006.",
      "The dots in the enlarged field are placed at random, they are not the real galaxies. Counting the faintest galaxies we do not see, Conselice et al. (2016) arrived at about 2 trillion, but measurements of how dark the sky is from New Horizons, far out in the solar system (Lauer et al. 2021), suggest there are fewer. Hubble Ultra Deep Field, Beckwith et al. 2006.",
    )}</p>`;
}
