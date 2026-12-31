/* ORBIT, theme: the distance ladder. A real picture for each rung, in public/img (most in
   img/distances), with who made it and the licence (PD: free to use). */

import type { Bilingual } from "../shared/pages.ts";
import type { RungKey } from "./ladder.ts";

export interface RungPicture {
  /** Path under img/. */
  file: string;
  caption: Bilingual;
  credit: string;
  license: string;
  source: string;
}

export const RUNG_PICTURES: Readonly<Record<RungKey, RungPicture>> = {
  ancient: {
    file: "distances/eratosthenes.jpg",
    caption: [
      "Eratosthenes underviser i Alexandria, malt av Bernardo Strozzi i 1635.",
      "Eratosthenes teaching in Alexandria, painted by Bernardo Strozzi in 1635.",
    ],
    credit: "Bernardo Strozzi, Musée des beaux-arts de Montréal",
    license: "PD",
    source:
      "https://commons.wikimedia.org/wiki/File:Eratosthenes_Teaching_in_Alexandria_(Bernardo_Strozzi,_Montreal).jpg",
  },
  transit: {
    file: "distances/venus-transit.jpg",
    caption: [
      "Venus foran sola 6. juni 2012, sett av Solar Dynamics Observatory. Neste gang er i 2117.",
      "Venus in front of the Sun on 6 June 2012, seen by the Solar Dynamics Observatory. The next one is in 2117.",
    ],
    credit: "NASA/SDO",
    license: "PD",
    source: "https://images.nasa.gov/details/GSFC_20171208_Archive_e001742",
  },
  laser: {
    file: "distances/laser.jpg",
    caption: [
      "Speilet Apollo 11 satte på Månen i 1969. Laserpulser fra jorda treffer det fortsatt.",
      "The mirror Apollo 11 left on the Moon in 1969. Laser pulses from Earth still hit it.",
    ],
    credit: "NASA",
    license: "PD",
    source: "https://commons.wikimedia.org/wiki/File:Apollo_11_Lunar_Laser_Ranging_Experiment.jpg",
  },
  parallax: {
    file: "distances/gaia.jpg",
    caption: [
      "Hele himmelen fra Gaia (2018): 1,7 milliarder stjerner, 1,3 milliarder med målt parallakse.",
      "The whole sky from Gaia (2018): 1.7 billion stars, 1.3 billion with a measured parallax.",
    ],
    credit: "ESA/Gaia/DPAC",
    license: "CC BY-SA 3.0 IGO",
    source: "https://commons.wikimedia.org/wiki/File:Gaia%E2%80%99s_sky_in_colour_ESA393127.jpg",
  },
  cepheids: {
    file: "distances/rs-puppis.jpg",
    caption: [
      "RS Puppis, en cefeide som pulserer hver 41,4 dag. Lyset ekkoer i støvet rundt, og ekkoet ga avstanden: 6 500 lysår.",
      "RS Puppis, a Cepheid that pulses every 41.4 days. The light echoes in the dust around it, and the echo gave its distance: 6,500 light years.",
    ],
    credit: "NASA, ESA & Hubble Heritage Team (STScI/AURA)-Hubble/Europe Collaboration",
    license: "CC BY 4.0",
    source: "https://esahubble.org/images/heic1323a/",
  },
  supernovae: {
    file: "distances/sn-1994d.jpg",
    caption: [
      "Supernova 1994D, prikken nede til venstre, lyser nesten like sterkt som hele galaksen NGC 4526.",
      "Supernova 1994D, the dot at lower left, shines almost as brightly as the whole galaxy NGC 4526.",
    ],
    credit: "NASA/ESA, The Hubble Key Project Team & The High-Z Supernova Search Team",
    license: "CC BY 4.0",
    source: "https://esahubble.org/images/opo9919i/",
  },
  redshift: {
    file: "calendar/dark.jpg",
    caption: [
      "Webbs første dype felt: galaksehopen SMACS 0723, og bak den galakser med lys strukket opp til z = 8,5.",
      "Webb's First Deep Field: the cluster SMACS 0723, and behind it galaxies with light stretched up to z = 8.5.",
    ],
    credit: "NASA, ESA, CSA & STScI",
    license: "CC BY 4.0",
    source: "https://esawebb.org/images/weic2209a/",
  },
  ruler: {
    file: "cosmos/cmb.jpg",
    caption: [
      "Bakgrunnsstrålingen fra WMAP. Flekkene har en foretrukket størrelse, og den er linjalen.",
      "The background radiation from WMAP. The spots have a preferred size, and that is the ruler.",
    ],
    credit: "NASA / WMAP Science Team",
    license: "PD",
    source: "https://commons.wikimedia.org/wiki/File:WMAP_2012.png",
  },
};
