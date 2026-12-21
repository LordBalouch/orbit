/* ORBIT, level 2: the places on the Moon where spacecraft have landed and worked (not the
   crashes and impacts). Coordinates in degrees, selenographic (east positive), from
   Wikipedia's «List of landings on extraterrestrial bodies» and the mission pages, which
   take them from NASA's Lunar Reconnaissance Orbiter pictures. Dates are the landing day in UTC. */

type Bilingual = readonly [no: string, en: string];

export interface Landing {
  id: string;
  name: string;
  /** Landing day, UTC. */
  date: string;
  who: Bilingual;
  /** "crew" (astronauts) or "robot". */
  kind: "crew" | "robot";
  lat: number;
  lon: number;
  /** The English Wikipedia article. */
  wiki: string;
  place: Bilingual;
  text: Bilingual;
  /** A rover whose route the page has (public/data/mars.json). */
  rover?: "curiosity" | "perseverance";
}

export const LANDINGS: readonly Landing[] = [
  {
    id: "luna-9",
    name: "Luna 9",
    date: "1966-02-03",
    who: ["Sovjetunionen", "Soviet Union"],
    kind: "robot",
    lat: 7.08,
    lon: -64.37,
    wiki: "Luna_9",
    place: ["Stormenes hav", "Oceanus Procellarum"],
    text: [
      "Den første myke landingen på et annet himmellegeme, og de første bildene fra overflaten. Den viste at bakken bar en lander og ikke var dyp støv.",
      "The first soft landing on another world, and the first pictures from the surface. It showed that the ground could carry a lander and was not deep dust.",
    ],
  },
  {
    id: "surveyor-1",
    name: "Surveyor 1",
    date: "1966-06-02",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: -2.474,
    lon: -43.339,
    wiki: "Surveyor_1",
    place: ["Stormenes hav, ved krateret Flamsteed", "Oceanus Procellarum, near Flamsteed crater"],
    text: [
      "USAs første myke landing. Den sendte over 11 000 bilder hjem og prøvde ut landingen Apollo skulle bruke.",
      "The first American soft landing. It sent home more than 11,000 pictures and tried out the landing Apollo would use.",
    ],
  },
  {
    id: "apollo-11",
    name: "Apollo 11",
    date: "1969-07-20",
    who: ["NASA · Neil Armstrong og Buzz Aldrin", "NASA · Neil Armstrong and Buzz Aldrin"],
    kind: "crew",
    lat: 0.67408,
    lon: 23.47297,
    wiki: "Apollo_11",
    place: ["Stillhetens hav (Tranquility Base)", "Sea of Tranquility (Tranquility Base)"],
    text: [
      "De første menneskene på Månen. De var ute i to og en halv time og tok med 21,5 kg stein hjem. Speilet de satte ut, brukes fortsatt til å måle avstanden til Månen med laser.",
      "The first people on the Moon. They were outside for two and a half hours and brought home 21.5 kg of rock. The mirror they left is still used to measure the distance to the Moon by laser.",
    ],
  },
  {
    id: "apollo-12",
    name: "Apollo 12",
    date: "1969-11-19",
    who: ["NASA · Pete Conrad og Alan Bean", "NASA · Pete Conrad and Alan Bean"],
    kind: "crew",
    lat: -3.01239,
    lon: -23.42157,
    wiki: "Apollo_12",
    place: ["Stormenes hav", "Oceanus Procellarum"],
    text: [
      "En presisjonslanding 180 meter fra Surveyor 3, som hadde stått der i to og et halvt år. Astronautene skrudde løs deler av den og tok dem med hjem.",
      "A precision landing 180 metres from Surveyor 3, which had stood there for two and a half years. The astronauts took parts of it home.",
    ],
  },
  {
    id: "luna-16",
    name: "Luna 16",
    date: "1970-09-20",
    who: ["Sovjetunionen", "Soviet Union"],
    kind: "robot",
    lat: -0.683,
    lon: 56.3,
    wiki: "Luna_16",
    place: ["Fruktbarhetens hav", "Sea of Fertility (Mare Fecunditatis)"],
    text: [
      "Den første roboten som hentet stein fra Månen og sendte den til jorda: 101 gram.",
      "The first robot to collect lunar soil and send it to Earth: 101 grams.",
    ],
  },
  {
    id: "lunokhod-1",
    name: "Luna 17 · Lunokhod 1",
    date: "1970-11-17",
    who: ["Sovjetunionen", "Soviet Union"],
    kind: "robot",
    lat: 38.28,
    lon: -35.0,
    wiki: "Lunokhod_1",
    place: ["Regnhavet", "Sea of Rains (Mare Imbrium)"],
    text: [
      "Det første fjernstyrte kjøretøyet på en annen klode. Førere på jorda styrte det 10,5 km på ti måneder.",
      "The first remote-controlled rover on another world. Drivers on Earth steered it 10.5 km over ten months.",
    ],
  },
  {
    id: "apollo-14",
    name: "Apollo 14",
    date: "1971-02-05",
    who: ["NASA · Alan Shepard og Edgar Mitchell", "NASA · Alan Shepard and Edgar Mitchell"],
    kind: "crew",
    lat: -3.6453,
    lon: -17.47136,
    wiki: "Apollo_14",
    place: ["Fra Mauro-høylandet", "Fra Mauro highlands"],
    text: [
      "Landet der Apollo 13 skulle ha landet. Shepard slo to golfballer, og de tok med 42 kg stein hjem.",
      "Landed where Apollo 13 should have. Shepard hit two golf balls, and they brought home 42 kg of rock.",
    ],
  },
  {
    id: "apollo-15",
    name: "Apollo 15",
    date: "1971-07-30",
    who: ["NASA · David Scott og James Irwin", "NASA · David Scott and James Irwin"],
    kind: "crew",
    lat: 26.13222,
    lon: 3.63386,
    wiki: "Apollo_15",
    place: ["Hadley-renna ved Apenninene", "Hadley Rille, by the Apennine mountains"],
    text: [
      "Den første månebilen. De kjørte 28 km langs fjellene og den dype renna, og fant «Genesis-steinen», nesten like gammel som Månen.",
      "The first lunar rover. They drove 28 km along the mountains and the deep rille, and found the «Genesis Rock», almost as old as the Moon.",
    ],
  },
  {
    id: "apollo-16",
    name: "Apollo 16",
    date: "1972-04-21",
    who: ["NASA · John Young og Charles Duke", "NASA · John Young and Charles Duke"],
    kind: "crew",
    lat: -8.97301,
    lon: 15.50019,
    wiki: "Apollo_16",
    place: ["Descartes-høylandet", "Descartes highlands"],
    text: [
      "Den eneste Apollo-landingen i høylandet midt på forsiden. De ventet vulkansk stein, men fant knust stein fra nedslag. 95 kg ble tatt med hjem.",
      "The only Apollo landing in the central highlands. They expected volcanic rock but found rock broken by impacts. 95 kg came home.",
    ],
  },
  {
    id: "apollo-17",
    name: "Apollo 17",
    date: "1972-12-11",
    who: ["NASA · Eugene Cernan og Harrison Schmitt", "NASA · Eugene Cernan and Harrison Schmitt"],
    kind: "crew",
    lat: 20.1908,
    lon: 30.77168,
    wiki: "Apollo_17",
    place: ["Taurus-Littrow-dalen", "Taurus–Littrow valley"],
    text: [
      "Den siste gangen mennesker var på Månen. Schmitt var geolog, den eneste forskeren som har gått der. De var ute i 22 timer og tok med 111 kg stein hjem.",
      "The last time people were on the Moon. Schmitt was a geologist, the only scientist to have walked there. They were outside for 22 hours and brought home 111 kg of rock.",
    ],
  },
  {
    id: "lunokhod-2",
    name: "Luna 21 · Lunokhod 2",
    date: "1973-01-15",
    who: ["Sovjetunionen", "Soviet Union"],
    kind: "robot",
    lat: 25.85,
    lon: 30.45,
    wiki: "Lunokhod_2",
    place: ["Krateret Le Monnier, ved Klarhetens hav", "Le Monnier crater, by the Sea of Serenity"],
    text: [
      "Kjørte omtrent 40 km på fire måneder, en rekord for kjøretøy på andre kloder fram til Opportunity på Mars i 2014.",
      "Drove about 40 km in four months, a record for rovers on other worlds until Opportunity on Mars in 2014.",
    ],
  },
  {
    id: "luna-24",
    name: "Luna 24",
    date: "1976-08-18",
    who: ["Sovjetunionen", "Soviet Union"],
    kind: "robot",
    lat: 12.75,
    lon: 62.2,
    wiki: "Luna_24",
    place: ["Krisenes hav", "Sea of Crises (Mare Crisium)"],
    text: [
      "Boret to meter ned og sendte 170 gram til jorda. Etter den landet ingen på Månen på 37 år.",
      "Drilled two metres down and sent 170 grams to Earth. After it, nobody landed on the Moon for 37 years.",
    ],
  },
  {
    id: "change-3",
    name: "Chang'e 3 · Yutu",
    date: "2013-12-14",
    who: ["Kina", "China"],
    kind: "robot",
    lat: 44.12,
    lon: -19.51,
    wiki: "Chang%27e_3",
    place: ["Regnhavet", "Sea of Rains (Mare Imbrium)"],
    text: [
      "Kinas første landing, med det lille kjøretøyet Yutu («Jadeharen»). Landeren virket i mange år.",
      "China's first landing, with the small rover Yutu («Jade Rabbit»). The lander worked for many years.",
    ],
  },
  {
    id: "change-4",
    name: "Chang'e 4 · Yutu-2",
    date: "2019-01-03",
    who: ["Kina", "China"],
    kind: "robot",
    lat: -45.4561,
    lon: 177.5885,
    wiki: "Chang%27e_4",
    place: ["Von Kármán-krateret, baksiden", "Von Kármán crater, far side"],
    text: [
      "Den første landingen på baksiden av Månen, som aldri vender mot jorda. Signalene går via satellitten Queqiao bak Månen. Yutu-2 har kjørt i mange år.",
      "The first landing on the far side of the Moon, which never faces Earth. The signals go through the Queqiao satellite behind the Moon. Yutu-2 has driven for years.",
    ],
  },
  {
    id: "change-5",
    name: "Chang'e 5",
    date: "2020-12-01",
    who: ["Kina", "China"],
    kind: "robot",
    lat: 43.0576,
    lon: -51.9161,
    wiki: "Chang%27e_5",
    place: ["Stormenes hav, ved Mons Rümker", "Oceanus Procellarum, by Mons Rümker"],
    text: [
      "Hentet 1 731 gram til jorda, de første prøvene siden 1976. Steinen er bare rundt to milliarder år gammel, yngre enn alt Apollo fant.",
      "Brought 1,731 grams to Earth, the first samples since 1976. The rock is only about two billion years old, younger than anything Apollo found.",
    ],
  },
  {
    id: "chandrayaan-3",
    name: "Chandrayaan-3",
    date: "2023-08-23",
    who: ["India (ISRO)", "India (ISRO)"],
    kind: "robot",
    lat: -69.373,
    lon: 32.319,
    wiki: "Chandrayaan-3",
    place: ["Nær sørpolen (Shiv Shakti)", "Near the south pole (Shiv Shakti)"],
    text: [
      "Indias første landing, den gang lengst sør på Månen. Kjøretøyet Pragyan målte svovel i bakken.",
      "India's first landing, at the time the furthest south on the Moon. The Pragyan rover measured sulphur in the ground.",
    ],
  },
  {
    id: "slim",
    name: "SLIM",
    date: "2024-01-19",
    who: ["Japan (JAXA)", "Japan (JAXA)"],
    kind: "robot",
    lat: -13.316,
    lon: 25.251,
    wiki: "Smart_Lander_for_Investigating_Moon",
    place: ["Ved krateret Shioli", "By Shioli crater"],
    text: [
      "Japans første landing, under 100 meter fra målet. Den ble stående på nesen, men virket likevel.",
      "Japan's first landing, less than 100 metres from its target. It ended up on its nose, but worked anyway.",
    ],
  },
  {
    id: "im-1",
    name: "IM-1 Odysseus",
    date: "2024-02-22",
    who: ["Intuitive Machines (USA)", "Intuitive Machines (USA)"],
    kind: "robot",
    lat: -80.13,
    lon: 1.44,
    wiki: "IM-1",
    place: ["Ved Malapert A, nær sørpolen", "By Malapert A, near the south pole"],
    text: [
      "Den første landingen et privat firma har gjort, og USAs første siden 1972. Den veltet på siden, men sendte data i en uke.",
      "The first landing by a private company, and the first American one since 1972. It tipped onto its side but sent data for a week.",
    ],
  },
  {
    id: "change-6",
    name: "Chang'e 6",
    date: "2024-06-01",
    who: ["Kina", "China"],
    kind: "robot",
    lat: -41.6385,
    lon: -153.9852,
    wiki: "Chang%27e_6",
    place: ["Apollo-krateret, baksiden", "Apollo basin, far side"],
    text: [
      "Hentet 1 935 gram fra baksiden, de første prøvene derfra. Krateret ligger i det største nedslagsbassenget på Månen.",
      "Brought 1,935 grams from the far side, the first samples from there. The crater lies in the biggest impact basin on the Moon.",
    ],
  },
  {
    id: "blue-ghost-1",
    name: "Blue Ghost 1",
    date: "2025-03-02",
    who: ["Firefly Aerospace (USA)", "Firefly Aerospace (USA)"],
    kind: "robot",
    lat: 18.56,
    lon: 61.81,
    wiki: "Blue_Ghost_Mission_1",
    place: ["Krisenes hav, ved Mons Latreille", "Sea of Crises, by Mons Latreille"],
    text: [
      "Den første private landingen som gikk helt som planlagt. Den filmet en solformørkelse sett fra Månen, da jorda gikk foran sola, og en solnedgang.",
      "The first private landing that went fully to plan. It filmed a solar eclipse seen from the Moon, as Earth passed in front of the Sun, and a sunset.",
    ],
  },
  {
    id: "im-2",
    name: "IM-2 Athena",
    date: "2025-03-06",
    who: ["Intuitive Machines (USA)", "Intuitive Machines (USA)"],
    kind: "robot",
    lat: -84.79,
    lon: 29.2,
    wiki: "IM-2",
    place: ["Mons Mouton, nær sørpolen", "Mons Mouton, near the south pole"],
    text: [
      "Den sørligste landingen så langt. Den landet i et lite krater, veltet og fikk for lite strøm, og virket i under et døgn.",
      "The southernmost landing so far. It came down in a small crater, tipped over, got too little power and worked for less than a day.",
    ],
  },
];

/* The landings on Mars that worked, from the same list on Wikipedia and the mission pages
   (planetocentric latitude, east longitude). Mars 3 sent for only about 20 seconds, but it was
   the first soft landing, so it is here. */
export const MARS_LANDINGS: readonly Landing[] = [
  {
    id: "mars-3",
    name: "Mars 3",
    date: "1971-12-02",
    who: ["Sovjetunionen", "Soviet Union"],
    kind: "robot",
    lat: -45,
    lon: -158,
    wiki: "Mars_3",
    place: ["Terra Sirenum", "Terra Sirenum"],
    text: [
      "Den første myke landingen på Mars. Den sendte i omtrent 20 sekunder, midt i en stor støvstorm, og ble så stille.",
      "The first soft landing on Mars. It sent for about 20 seconds, in the middle of a great dust storm, and then fell silent.",
    ],
  },
  {
    id: "viking-1",
    name: "Viking 1",
    date: "1976-07-20",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: 22.27,
    lon: -47.95,
    wiki: "Viking_1",
    place: ["Chryse Planitia", "Chryse Planitia"],
    text: [
      "Den første landingen på Mars som virket lenge: over seks år. Den tok de første fargebildene fra overflaten og lette etter liv i jorda, med svar som fortsatt diskuteres.",
      "The first landing on Mars that lasted: more than six years. It took the first colour pictures from the surface and looked for life in the soil, with answers that are still argued over.",
    ],
  },
  {
    id: "viking-2",
    name: "Viking 2",
    date: "1976-09-03",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: 47.64,
    lon: 134.29,
    wiki: "Viking_2",
    place: ["Utopia Planitia", "Utopia Planitia"],
    text: [
      "Landet langt mot nord og fotograferte rim på steinene om vinteren. Den virket i nesten fire år.",
      "Landed far to the north and photographed frost on the rocks in winter. It worked for almost four years.",
    ],
  },
  {
    id: "pathfinder",
    name: "Mars Pathfinder",
    date: "1997-07-04",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: 19.13,
    lon: -33.22,
    wiki: "Mars_Pathfinder",
    place: ["Ares Vallis", "Ares Vallis"],
    text: [
      "Landet med kollisjonsputer og satte ut Sojourner, den første roveren på en annen planet. Den kjørte rundt landeren i nesten tre måneder.",
      "Bounced down on airbags and set out Sojourner, the first rover on another planet. It drove round the lander for almost three months.",
    ],
  },
  {
    id: "spirit",
    name: "Spirit",
    date: "2004-01-04",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: -14.5684,
    lon: 175.4726,
    wiki: "Spirit_(rover)",
    place: ["Gusev-krateret", "Gusev crater"],
    text: [
      "Kjørte 7,7 km og fant spor etter varme kilder. Den satt fast i sand i 2009 og ga lyd fra seg siste gang i 2010.",
      "Drove 7.7 km and found traces of hot springs. It got stuck in sand in 2009 and was last heard from in 2010.",
    ],
  },
  {
    id: "opportunity",
    name: "Opportunity",
    date: "2004-01-25",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: -1.9462,
    lon: -5.5266,
    wiki: "Opportunity_(rover)",
    place: ["Meridiani Planum", "Meridiani Planum"],
    text: [
      "Skulle virke i 90 dager, men kjørte i nesten 15 år og 45 km, lenger enn noe annet kjøretøy utenfor jorda da den stoppet. Den fant spor etter saltvann. En støvstorm i 2018 tok strømmen.",
      "Was meant to last 90 days, but drove for almost 15 years and 45 km, further than any other vehicle beyond Earth when it stopped. It found traces of salty water. A dust storm in 2018 took its power.",
    ],
  },
  {
    id: "phoenix",
    name: "Phoenix",
    date: "2008-05-25",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: 68.22,
    lon: -125.75,
    wiki: "Phoenix_(spacecraft)",
    place: ["Vastitas Borealis, nær nordpolen", "Vastitas Borealis, near the north pole"],
    text: [
      "Gravde fram is like under overflaten og så snø falle fra skyene. Den virket i fem måneder, til vinteren kom.",
      "Dug up ice just under the surface and saw snow fall from the clouds. It worked for five months, until winter came.",
    ],
  },
  {
    id: "curiosity",
    name: "Curiosity",
    date: "2012-08-06",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: -4.5895,
    lon: 137.4417,
    wiki: "Curiosity_(rover)",
    place: ["Gale-krateret", "Gale crater"],
    text: [
      "En rover på størrelse med en bil, senket ned i tau fra en «himmelkran». Den fant ut at Gale-krateret en gang var en innsjø der liv kunne ha levd, og klatrer fortsatt opp fjellet Mount Sharp midt i krateret.",
      "A rover the size of a car, lowered on cables from a «sky crane». It found that Gale crater was once a lake where life could have lived, and it is still climbing Mount Sharp in the middle of the crater.",
    ],
    rover: "curiosity",
  },
  {
    id: "insight",
    name: "InSight",
    date: "2018-11-26",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: 4.502,
    lon: 135.623,
    wiki: "InSight",
    place: ["Elysium Planitia", "Elysium Planitia"],
    text: [
      "Lyttet etter marsskjelv, målte over 1 300 av dem og fant ut hvor stor kjernen i Mars er. Støv på solcellepanelene tok strømmen i 2022.",
      "Listened for marsquakes, recorded more than 1,300 of them and worked out how big the core of Mars is. Dust on its solar panels took its power in 2022.",
    ],
  },
  {
    id: "perseverance",
    name: "Perseverance",
    date: "2021-02-18",
    who: ["NASA", "NASA"],
    kind: "robot",
    lat: 18.4447,
    lon: 77.4508,
    wiki: "Perseverance_(rover)",
    place: ["Jezero-krateret", "Jezero crater"],
    text: [
      "Landet i et gammelt elvedelta og samler stein i rør som en dag kan hentes til jorda. Den hadde med helikopteret Ingenuity, som tok den første flyturen på en annen planet og fløy 72 ganger.",
      "Landed in an old river delta and collects rock in tubes that may one day be brought to Earth. It carried the helicopter Ingenuity, which made the first flight on another planet and flew 72 times.",
    ],
    rover: "perseverance",
  },
  {
    id: "zhurong",
    name: "Zhurong",
    date: "2021-05-14",
    who: ["Kina (CNSA)", "China (CNSA)"],
    kind: "robot",
    lat: 25.066,
    lon: 109.925,
    wiki: "Zhurong_(rover)",
    place: ["Utopia Planitia", "Utopia Planitia"],
    text: [
      "Kinas første rover på Mars; Kina ble det andre landet med en rover som virket der. Den kjørte nesten 2 km før den gikk i dvale for vinteren i 2022 og ikke våknet igjen.",
      "China's first rover on Mars, making China the second country with a working rover there. It drove almost 2 km before it went to sleep for the winter in 2022 and did not wake again.",
    ],
  },
];

/** Both worlds in one list: the Moon's landings first, then those on Mars. */
export const SITES: readonly Landing[] = [...LANDINGS, ...MARS_LANDINGS];
export const onMars = (j: number) => j >= LANDINGS.length;
export const MARS_RADIUS_KM = 3389.5;

// A point on a globe as a unit vector in its own frame: y is north, x is longitude 0 (which on
// the Moon faces Earth), z is 90° west, as the globes on level 2 are built.
export function local(lat: number, lon: number): [number, number, number] {
  const a = (lat * Math.PI) / 180;
  const b = (lon * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)];
}

// Distance along the surface between two points, in km (the Moon's mean radius 1737.4 km).
export function distanceKm(
  a: Pick<Landing, "lat" | "lon">,
  b: Pick<Landing, "lat" | "lon">,
  r = 1737.4,
): number {
  const p = local(a.lat, a.lon);
  const q = local(b.lat, b.lon);
  return r * Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
}
