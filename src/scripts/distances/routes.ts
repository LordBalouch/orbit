/* ORBIT, theme: the distance ladder, the tab «Other routes». Methods beside the ladder: some
   stand on it (red giants, Tully–Fisher), some check it with pure geometry (the masers), and
   some skip it altogether (sirens and lenses). Each gives its own expansion rate. */

import type { Bilingual } from "../shared/pages.ts";
import type { RungPicture } from "./pictures.ts";

interface Route {
  key: string;
  name: Bilingual;
  /** How far it reaches (light years). */
  near: number;
  far: number;
  /** Does it need the ladder below it? */
  onLadder: boolean;
  text: Bilingual;
  /** The expansion rate it gives (km/s per Mpc): value, error below, error above, and who. */
  h0: readonly [number, number, number, string];
  picture: RungPicture;
}

export const ROUTES: readonly Route[] = [
  {
    key: "trgb",
    name: ["Toppen av de røde kjempene", "The tip of the red giant branch"],
    near: 1e5,
    far: 1.3e8,
    onLadder: true,
    text: [
      "En rød kjempe blir aldri sterkere enn en bestemt grense før heliumet i kjernen tenner. De sterkeste røde kjempene i en galakse lyser derfor nesten like sterkt overalt, og de ligger i gamle stjerner utenfor støvet. Wendy Freedmans gruppe brukte dem med JWST i stedet for cefeidene.",
      "A red giant never grows brighter than a certain limit before the helium in its core ignites. The brightest red giants in a galaxy therefore shine almost equally everywhere, and they sit among old stars away from the dust. Wendy Freedman's group used them with JWST instead of the Cepheids.",
    ],
    h0: [69.96, 1.54, 1.54, "CCHP 2024"],
    picture: {
      file: "distances/trgb.jpg",
      caption: [
        "Dverggalaksen PGC 18431. Hubble tok bildet for å finne de sterkeste røde kjempene og avstanden.",
        "The dwarf galaxy PGC 18431. Hubble took the picture to find the brightest red giants and the distance.",
      ],
      credit: "ESA/Hubble & NASA",
      license: "CC BY 4.0",
      source: "https://esahubble.org/images/potw1523a/",
    },
  },
  {
    key: "tully-fisher",
    name: ["Tully–Fisher: farten gir lyset", "Tully–Fisher: the speed gives the light"],
    near: 1e7,
    far: 1e9,
    onLadder: true,
    text: [
      "Jo fortere en spiralgalakse snurrer, jo mer masse og lys har den. Farten måles i radiolinja fra hydrogen ved 21 cm, og den gir den sanne lysstyrken. Slik får tusenvis av galakser en avstand, men metoden må kalibreres på galakser med cefeider eller røde kjemper.",
      "The faster a spiral galaxy spins, the more mass and light it has. The speed is measured in the radio line of hydrogen at 21 cm, and it gives the true brightness. That way thousands of galaxies get a distance, but the method has to be calibrated on galaxies with Cepheids or red giants.",
    ],
    h0: [75.1, 2.8, 2.8, "Schombert, McGaugh og Lelli 2020"],
    picture: {
      file: "distances/tully.jpg",
      caption: [
        "NGC 4710 sett fra kanten. Når vi ser en skive fra siden, kommer den ene kanten mot oss og den andre bort.",
        "NGC 4710 seen edge on. When we see a disc from the side, one edge comes towards us and the other moves away.",
      ],
      credit: "NASA & ESA",
      license: "CC BY 4.0",
      source: "https://esahubble.org/images/heic0914a/",
    },
  },
  {
    key: "maser",
    name: ["Vannmaseren i NGC 4258", "The water maser in NGC 4258"],
    near: 2e7,
    far: 4.5e8,
    onLadder: false,
    text: [
      "I NGC 4258 går skyer av vanndamp i bane rundt det svarte hullet i midten og lyser som naturlige masere. Radioteleskoper over hele jorda måler hvor fort skyene går og hvor mye de flytter seg på himmelen, og ren geometri gir avstanden: 24,7 millioner lysår, på 1,5 % nær. Den er et av ankrene for cefeidene.",
      "In NGC 4258 clouds of water vapour orbit the black hole in the middle and shine as natural masers. Radio telescopes across the Earth measure how fast the clouds move and how far they shift on the sky, and pure geometry gives the distance: 24.7 million light years, to within 1.5 %. It is one of the anchors for the Cepheids.",
    ],
    h0: [73.9, 3.0, 3.0, "Megamaser Cosmology Project 2020"],
    picture: {
      file: "distances/maser.jpg",
      caption: [
        "Messier 106, også kalt NGC 4258. Maseren ligger helt i midten, for liten til å se her.",
        "Messier 106, also called NGC 4258. The maser is right in the middle, too small to see here.",
      ],
      credit: "NASA, ESA, Hubble Heritage Team (STScI/AURA) & R. Gendler",
      license: "CC BY 4.0",
      source: "https://esahubble.org/images/heic1302a/",
    },
  },
  {
    key: "siren",
    name: ["Gravitasjonsbølger: standard sirener", "Gravitational waves: standard sirens"],
    near: 1.3e8,
    far: 1e10,
    onLadder: false,
    text: [
      "17. august 2017 kolliderte to nøytronstjerner i galaksen NGC 4993. Formen på gravitasjonsbølgene sier hvor kraftige de egentlig var, så styrken her gir avstanden direkte, uten noe trinn under. Galaksen ga rødforskyvningen. Én hendelse ga en Hubble-konstant, med stor usikkerhet. Flere vil komme.",
      "On 17 August 2017 two neutron stars collided in the galaxy NGC 4993. The shape of the gravitational waves tells how strong they really were, so their strength here gives the distance directly, with no rung below. The galaxy gave the redshift. One event gave a Hubble constant, with a large uncertainty. More will come.",
    ],
    h0: [70.0, 8.0, 12.0, "LIGO og Virgo 2017"],
    picture: {
      file: "distances/kilonova.jpg",
      caption: [
        "To nøytronstjerner som kolliderer, slik som i GW170817 (tegning).",
        "Two neutron stars colliding, as in GW170817 (artist's impression).",
      ],
      credit: "ESO/L. Calçada/M. Kornmesser",
      license: "CC BY 4.0",
      source: "https://www.eso.org/public/images/eso1733a/",
    },
  },
  {
    key: "lens",
    name: ["Linser og tidsforsinkelse", "Lenses and time delays"],
    near: 3e9,
    far: 1e10,
    onLadder: false,
    text: [
      "En galakse foran en fjern kvasar bøyer lyset, så vi ser kvasaren flere ganger. Lyset går ulike veier, så når kvasaren blinker, kommer blinket fram til bildene til ulik tid, med dager eller uker imellom. Forsinkelsen gir avstandene og universets vekst uten noen stige.",
      "A galaxy in front of a distant quasar bends the light, so we see the quasar several times. The light takes different paths, so when the quasar flickers, the flicker reaches the images at different times, days or weeks apart. The delay gives the distances and the growth of the universe without any ladder.",
    ],
    h0: [73.3, 1.8, 1.7, "H0LiCOW 2020"],
    picture: {
      file: "distances/lens.jpg",
      caption: [
        "Kvasaren HE0435-1223 sett fire ganger rundt galaksen som bøyer lyset. Den er en av H0LiCOW-linsene.",
        "The quasar HE0435-1223 seen four times around the galaxy that bends its light. It is one of the H0LiCOW lenses.",
      ],
      credit: "ESA/Hubble, NASA, Suyu et al.",
      license: "CC BY 4.0",
      source: "https://esahubble.org/images/heic1702a/",
    },
  },
];
