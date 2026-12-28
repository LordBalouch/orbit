/* ORBIT, theme: sizes. How we know: for every thing, the way its size was found (a ruler, a
   microscope, X-rays, radar, a spacecraft, a standard candle, a formula), and how long light
   takes to cross it. */

import { tr } from "../shared/language.ts";
import { countText } from "./you.ts";

type Method =
  | "theory"
  | "collider"
  | "scattering"
  | "spectra"
  | "xray"
  | "electron-microscope"
  | "microscope"
  | "ruler"
  | "radar"
  | "probe"
  | "geodesy"
  | "angle"
  | "interferometry"
  | "brightness"
  | "orbits"
  | "bent-light"
  | "shadow"
  | "reckoning"
  | "candles"
  | "flows"
  | "cosmology";

/** The name of each way of measuring, in Norwegian and English. */
const METHOD_NAMES: Readonly<Record<Method, readonly [string, string]>> = {
  theory: ["Regnet ut", "Worked out"],
  collider: ["Partikkelkollisjoner", "Particle collisions"],
  scattering: ["Spredning", "Scattering"],
  spectra: ["Spektrallinjer", "Spectral lines"],
  xray: ["Røntgenkrystallografi", "X-ray crystallography"],
  "electron-microscope": ["Elektronmikroskop", "Electron microscope"],
  microscope: ["Lysmikroskop", "Light microscope"],
  ruler: ["Linjal og målebånd", "Ruler and tape"],
  radar: ["Radar", "Radar"],
  probe: ["Romsonder", "Spacecraft"],
  geodesy: ["Satellittgeodesi", "Satellite geodesy"],
  angle: ["Vinkel og avstand", "Angle and distance"],
  interferometry: ["Interferometri", "Interferometry"],
  brightness: ["Lysstyrke og temperatur", "Brightness and temperature"],
  orbits: ["Baner", "Orbits"],
  "bent-light": ["Bøyd lys", "Bent light"],
  shadow: ["Bilde av skyggen", "A picture of the shadow"],
  reckoning: ["Regnet bakover", "Worked back"],
  candles: ["Standardlys", "Standard candles"],
  flows: ["Galaksestrømmer", "Galaxy flows"],
  cosmology: ["Kosmologi", "Cosmology"],
};

/** For each thing: the method, and a sentence on how, in Norwegian and English. */
const HOW: Readonly<Record<string, readonly [Method, string, string]>> = {
  planck: [
    "theory",
    "Satt sammen av tre naturkonstanter: ℓ = √(ħG/c³). Ingen har målt noe så lite, og ingen vet hvordan.",
    "Built from three constants of nature: ℓ = √(ħG/c³). Nobody has measured anything this small, or knows how.",
  ],
  string: [
    "theory",
    "Bare teori: ingen eksperiment har sett en streng, og størrelsen er et anslag.",
    "Only theory: no experiment has seen a string, and the size is a guess.",
  ],
  electron: [
    "collider",
    "Elektronets magnetisme (g-faktoren) er målt på tolv siffer og stemmer med en punktpartikkel. Det gir grensen.",
    "The electron's magnetism (its g-factor) is measured to twelve digits and matches a point particle. That sets the limit.",
  ],
  quark: [
    "collider",
    "Kollisjoner i LHC og HERA viser ingen indre struktur, ned til grensen.",
    "Collisions at the LHC and HERA show no inner structure, down to the limit.",
  ],
  proton: [
    "scattering",
    "Elektroner skutt mot protoner, og lys fra myonisk hydrogen, der et tungt myon går tett inntil protonet. Radien er 0,84 fm.",
    "Electrons fired at protons, and light from muonic hydrogen, where a heavy muon orbits close to the proton. The radius is 0.84 fm.",
  ],
  "gold-nucleus": [
    "scattering",
    "Hvordan elektroner bøyes av kjernen, avslører ladningen inni. Rutherford fant kjernen slik i 1911, med alfapartikler mot gullfolie.",
    "How electrons bend round the nucleus reveals the charge inside. Rutherford found the nucleus this way in 1911, with alpha particles on gold foil.",
  ],
  hydrogen: [
    "spectra",
    "Lyset atomet sender ut, gir energinivåene, og kvantemekanikken gir skyen: Bohr-radien er 0,053 nm.",
    "The light the atom gives off sets its energy levels, and quantum mechanics gives the cloud: the Bohr radius is 0.053 nm.",
  ],
  water: [
    "xray",
    "Røntgen- og nøytronstråler mot is og vann: mønsteret de sprer, gir avstanden mellom atomene.",
    "X-rays and neutrons on ice and water: the pattern they scatter into gives the distances between the atoms.",
  ],
  buckyball: [
    "xray",
    "Røntgenkrystallografi, og sveipetunnelmikroskop som kjenner over atomene ett og ett.",
    "X-ray crystallography, and scanning tunnelling microscopes that feel the atoms one by one.",
  ],
  dna: [
    "xray",
    "Røntgenbilder av DNA-fibre, som Rosalind Franklins «Foto 51» fra 1952, viste dobbeltheliksen og bredden på 2 nm.",
    "X-ray pictures of DNA fibres, like Rosalind Franklin's Photo 51 from 1952, showed the double helix and its width of 2 nm.",
  ],
  hemoglobin: [
    "xray",
    "Max Perutz brukte over tjue år på røntgenbildene som gav formen, og fikk Nobelprisen i 1962.",
    "Max Perutz spent over twenty years on the X-ray pictures that gave its shape, and won the Nobel Prize in 1962.",
  ],
  virus: [
    "electron-microscope",
    "Elektroner har mye kortere bølgelengde enn lys, så de ser det lys ikke kan. Kryo-elektronmikroskopi ser selve piggene.",
    "Electrons have a far shorter wavelength than light, so they see what light cannot. Cryo-electron microscopy sees the spikes themselves.",
  ],
  bacterium: [
    "microscope",
    "Antoni van Leeuwenhoek så bakterier først, i 1676, gjennom linser han slipte selv.",
    "Antoni van Leeuwenhoek saw bacteria first, in 1676, through lenses he ground himself.",
  ],
  "red-blood-cell": [
    "microscope",
    "Med en skala i okularet. Blodlegemene er så like at de selv brukes som målestokk i vevsprøver.",
    "With a scale in the eyepiece. The cells are so alike that they are used as a yardstick in tissue samples.",
  ],
  hair: [
    "microscope",
    "Mikroskop eller mikrometerskrue. Et hårstrå er fra 17 til 180 µm tykt.",
    "A microscope or a micrometer. A hair is 17 to 180 µm thick.",
  ],
  sand: [
    "ruler",
    "Siler med kjente hull. Sand er per definisjon korn fra 0,06 til 2 mm.",
    "Sieves with known holes. Sand is by definition grains from 0.06 to 2 mm.",
  ],
  flea: ["ruler", "Linjal og lupe.", "A ruler and a magnifying glass."],
  ant: ["ruler", "Linjal og lupe.", "A ruler and a magnifying glass."],
  "sugar-cube": ["ruler", "Linjal.", "A ruler."],
  debris: [
    "radar",
    "Radar på bakken følger biter ned til 5–10 cm i lav bane. Mindre biter anslås fra merkene de setter på satellitter.",
    "Ground radar tracks pieces down to 5–10 cm in low orbit. Smaller ones are estimated from the marks they leave on satellites.",
  ],
  person: [
    "ruler",
    "Målebånd. Du er rundt en centimeter høyere om morgenen enn om kvelden.",
    "A tape measure. You are about a centimetre taller in the morning than in the evening.",
  ],
  whale: [
    "ruler",
    "Målebånd på hvaler tatt i land under hvalfangsten. I dag måles de fra droner som flyr over dem.",
    "Tape measures on whales landed in the whaling days. Today they are measured from drones flying over them.",
  ],
  pitch: [
    "ruler",
    "Oppmålt etter reglene: i landskamper skal banen være 100–110 m lang og 64–75 m bred.",
    "Laid out by the rules: for internationals the pitch must be 100–110 m long and 64–75 m wide.",
  ],
  eiffel: [
    "ruler",
    "Gustave Eiffels tegninger, og i dag laser. Tårnet er rundt 15 cm høyere om sommeren, når jernet utvider seg i varmen.",
    "Gustave Eiffel's drawings, and lasers today. The tower is about 15 cm taller in summer, when the iron expands in the heat.",
  ],
  galdhopiggen: [
    "geodesy",
    "Kartverket måler med GPS på toppen. Nabotoppen Glittertind var lenge høyere med isen sin, men isen har smeltet.",
    "The mapping authority measures with GPS on the top. Neighbouring Glittertind was long higher with its ice cap, but the ice has melted.",
  ],
  everest: [
    "geodesy",
    "GPS på toppen og radar gjennom snøen, målt sammen av Kina og Nepal i 2020.",
    "GPS on the summit and radar through the snow, measured jointly by China and Nepal in 2020.",
  ],
  norway: [
    "geodesy",
    "Regnet ut fra omrisset av landet: den lengste rette linjen over fastlandet.",
    "Worked out from the outline of the country: the longest straight line across the mainland.",
  ],
  chelyabinsk: [
    "reckoning",
    "Regnet bakover fra videoer fra bilkameraer og fra infralyden eksplosjonen sendte rundt Jorda.",
    "Worked back from dashcam videos and from the infrasound the blast sent round the Earth.",
  ],
  iss: [
    "ruler",
    "Bygget etter tegning, del for del. Spennvidden er solcellepanelene.",
    "Built to drawings, piece by piece. The span is the solar panels.",
  ],
  starship: [
    "ruler",
    "Bygget etter tegning: 121 m med boosteren.",
    "Built to drawings: 121 m with the booster.",
  ],
  apophis: [
    "radar",
    "Radarekko fra Goldstone og Arecibo: forsinkelsen og frekvensen i ekkoet tegner formen.",
    "Radar echoes from Goldstone and Arecibo: the delay and frequency of the echo draw the shape.",
  ],
  bennu: [
    "probe",
    "Romsonden OSIRIS-REx kartla den tett og kom hjem med prøver i 2023.",
    "The OSIRIS-REx spacecraft mapped it closely and brought samples home in 2023.",
  ],
  "67p": [
    "probe",
    "Romsonden Rosetta gikk i bane rundt den i to år.",
    "The Rosetta spacecraft orbited it for two years.",
  ],
  chicxulub: [
    "reckoning",
    "Regnet bakover fra krateret, 180 km bredt, og mengden iridium i leirlaget fra den tiden.",
    "Worked back from the crater, 180 km wide, and the iridium in the clay layer from that time.",
  ],
  "neutron-star": [
    "bent-light",
    "Røntgenteleskopet NICER: tyngdekraften bøyer lyset fra varme flekker rundt stjernen, og hvor mye, avslører radien.",
    "The NICER X-ray telescope: gravity bends the light from hot spots round the star, and how much reveals the radius.",
  ],
  phobos: [
    "probe",
    "Bilder fra romsonder som Mars Express, som har fløyet tett forbi.",
    "Pictures from spacecraft such as Mars Express, which have flown close by.",
  ],
  arrokoth: [
    "probe",
    "Først fra skyggen den kastet da den gikk foran en stjerne i 2017, så fra New Horizons, som fløy forbi i 2019.",
    "First from the shadow it cast when it passed in front of a star in 2017, then from New Horizons, which flew by in 2019.",
  ],
  ceres: [
    "probe",
    "Romsonden Dawn gikk i bane rundt den fra 2015.",
    "The Dawn spacecraft orbited it from 2015.",
  ],
  pluto: [
    "probe",
    "New Horizons fløy forbi i 2015 og fant den litt større enn ventet.",
    "New Horizons flew by in 2015 and found it a little bigger than expected.",
  ],
  moon: [
    "angle",
    "Vinkelen den fyller på himmelen ganger avstanden. Avstanden måles med laser mot speil fra Apollo, nesten på millimeteren.",
    "The angle it fills in the sky times its distance. The distance is measured with lasers on mirrors left by Apollo, almost to the millimetre.",
  ],
  mercury: [
    "radar",
    "Radarekko fra Jorda, og romsonden MESSENGER i bane rundt den.",
    "Radar echoes from Earth, and the MESSENGER spacecraft in orbit round it.",
  ],
  mars: [
    "probe",
    "Laseren på Mars Global Surveyor målte høyden over hele planeten.",
    "The laser on Mars Global Surveyor measured heights across the whole planet.",
  ],
  earth: [
    "geodesy",
    "Eratosthenes regnet den ut for 2200 år siden fra skyggen av en pinne i to byer. I dag gir GPS og satellitter den på centimeteren.",
    "Eratosthenes worked it out 2,200 years ago from the shadow of a stick in two cities. Today GPS and satellites give it to the centimetre.",
  ],
  "sirius-b": [
    "brightness",
    "En stjerne som er varm, men svak, må være liten. Hubble målte lyset uten skjæret fra Sirius A ved siden av.",
    "A star that is hot but faint must be small. Hubble measured its light free of the glare from Sirius A beside it.",
  ],
  neptune: ["probe", "Voyager 2 fløy forbi i 1989.", "Voyager 2 flew by in 1989."],
  jupiter: [
    "probe",
    "Romsonder fra Pioneer til Juno, og skyggen når den går foran stjerner.",
    "Spacecraft from Pioneer to Juno, and its shadow when it passes in front of stars.",
  ],
  proxima: [
    "interferometry",
    "Teleskopene i VLT koblet sammen, så de ser like skarpt som ett teleskop med avstanden mellom dem.",
    "The VLT telescopes joined up, so they see as sharply as one telescope as wide as the distance between them.",
  ],
  sun: [
    "angle",
    "Vinkelen sola fyller på himmelen, en halv grad, ganger avstanden. Avstanden fikk vi med radar mot Venus.",
    "The angle the Sun fills in the sky, half a degree, times its distance. The distance came from radar on Venus.",
  ],
  "sgr-a": [
    "orbits",
    "Stjernene i bane rundt den gir massen, og massen gir horisonten. Event Horizon Telescope tok bilde av skyggen i 2022.",
    "The stars orbiting it give its mass, and the mass gives the horizon. The Event Horizon Telescope imaged its shadow in 2022.",
  ],
  rigel: [
    "brightness",
    "Lysstyrken og temperaturen gir størrelsen, når avstanden er kjent fra parallaksen.",
    "Its brightness and temperature give its size, once the distance is known from parallax.",
  ],
  "earth-orbit": [
    "radar",
    "Radar mot Venus og sporing av romsonder. Siden 2012 er den astronomiske enheten satt til nøyaktig 149 597 870 700 m.",
    "Radar on Venus and tracking of spacecraft. Since 2012 the astronomical unit is fixed at exactly 149,597,870,700 m.",
  ],
  betelgeuse: [
    "interferometry",
    "Den første stjernen som ble målt slik, i 1920. I dag tar ALMA og VLT bilde av selve overflaten.",
    "The first star measured this way, in 1920. Today ALMA and the VLT image its surface itself.",
  ],
  "solar-system": [
    "orbits",
    "Neptuns bane fra Keplers lover, skalert med den astronomiske enheten.",
    "Neptune's orbit from Kepler's laws, scaled with the astronomical unit.",
  ],
  m87: [
    "shadow",
    "Event Horizon Telescope koblet radioteleskoper over hele Jorda til ett så stort som planeten, og tok bilde av skyggen i 2019.",
    "The Event Horizon Telescope joined radio telescopes across the Earth into one as big as the planet, and imaged the shadow in 2019.",
  ],
  "ton-618": [
    "spectra",
    "Hvor fort gassen rundt virvler (bredden på spektrallinjene) gir massen, og massen gir horisonten.",
    "How fast the gas round it swirls (the width of its spectral lines) gives the mass, and the mass gives the horizon.",
  ],
  lmc: [
    "candles",
    "Avstanden fra Cepheider og dobbeltstjerner som formørker hverandre, så vinkelen den fyller på himmelen.",
    "The distance from Cepheids and eclipsing double stars, then the angle it fills in the sky.",
  ],
  "milky-way": [
    "candles",
    "Vi sitter inni, så kartet settes sammen av parallakser fra Gaia, radio fra hydrogengass og stjerner med kjent lysstyrke.",
    "We sit inside, so the map is pieced together from Gaia's parallaxes, radio from hydrogen gas and stars of known brightness.",
  ],
  andromeda: [
    "candles",
    "Edwin Hubble fant Cepheider i den i 1923, og viste at den er en egen galakse langt utenfor Melkeveien.",
    "Edwin Hubble found Cepheids in it in 1923, and showed it is a galaxy of its own far beyond the Milky Way.",
  ],
  "local-group": [
    "candles",
    "Avstanden til hver galakse med standardlys, og hvordan de beveger seg mot hverandre.",
    "The distance to each galaxy from standard candles, and how they move towards each other.",
  ],
  laniakea: [
    "flows",
    "Hvordan 8000 galakser beveger seg i tillegg til utvidelsen: der strømmene skilles, går grensen (2014).",
    "How 8,000 galaxies move on top of the expansion: where the flows part, the border runs (2014).",
  ],
  universe: [
    "cosmology",
    "Regnet ut fra hvor fort universet utvider seg og hvor gammelt det er, målt i bakgrunnsstrålingen og fjerne supernovaer.",
    "Worked out from how fast the universe expands and how old it is, measured in the background radiation and distant supernovae.",
  ],
};

/** How we know the size, as HTML: the method in bold, then the sentence. */
export function howText(key: string): string {
  const how = HOW[key];
  if (!how) return "";
  const [method, no, en] = how;
  const [nameNo, nameEn] = METHOD_NAMES[method];
  return `<b>${tr(nameNo, nameEn)}.</b> ${tr(no, en)}`;
}

const C = 299792458; // m/s
const YEAR = 3.15576e7; // s
const UNIVERSE_AGE = 13.8e9; // years

/** Time units, largest first: seconds each, then the name in Norwegian and English. */
const TIMES: readonly (readonly [number, string, string])[] = [
  [86400, "dager", "days"],
  [3600, "timer", "hours"],
  [60, "minutter", "minutes"],
  [1, "sekunder", "seconds"],
  [1e-3, "millisekunder", "milliseconds"],
  [1e-6, "mikrosekunder", "microseconds"],
  [1e-9, "nanosekunder", "nanoseconds"],
  [1e-12, "pikosekunder", "picoseconds"],
  [1e-15, "femtosekunder", "femtoseconds"],
  [1e-18, "attosekunder", "attoseconds"],
];

/** How long light takes to cross a size, as HTML. */
export function lightText(size: number): string {
  const s = size / C;
  const years = s / YEAR;
  if (years >= UNIVERSE_AGE)
    return tr(
      `${countText(years)} år, lenger enn universet har eksistert`,
      `${countText(years)} years, longer than the universe has existed`,
    );
  if (years >= 1) return tr(`${countText(years)} år`, `${countText(years)} years`);
  const unit = TIMES.find(([each]) => s >= each);
  if (!unit) return tr(`${countText(s)} sekunder`, `${countText(s)} seconds`);
  const [each, no, en] = unit;
  return `${countText(s / each)} ${tr(no, en)}`;
}

/** The light line on the card, as HTML. */
export function lightLine(key: string, size: number): string {
  const time = lightText(size);
  return key === "planck"
    ? tr(
        `Lyset bruker ${time} på tvers: Plancktiden, det korteste tidsrommet fysikken kan snakke om.`,
        `Light takes ${time} to cross: the Planck time, the shortest span physics can talk about.`,
      )
    : tr(`Lyset bruker ${time} på tvers.`, `Light takes ${time} to cross.`);
}
