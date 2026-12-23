/* ORBIT: the stops on the guided tours, in order, with their words and timing. The main tour
   goes outwards from the Earth to the edge of the universe; the atom's tour goes inwards, from
   the Big Bang to you. tour.ts runs them. */

import { tr } from "./language.ts";

export interface Step {
  /** The level, by its number on the zoom. */
  level: number;
  action: string;
  caption: string;
  seconds: number;
}

const step = (level: number, action: string, caption: string, seconds: number): Step => ({
  level,
  action,
  caption,
  seconds,
});

export const STEPS: readonly Step[] = [
  step(
    1,
    "home",
    tr(
      "Jorda akkurat nå, med alle de aktive satellittene i bane rundt den. Skyene er slik satellittene så dem i går.",
      "The Earth right now, with all the active satellites in orbit round it. The clouds are as the satellites saw them yesterday.",
    ),
    8,
  ),
  step(
    1,
    "iss",
    tr(
      "Den internasjonale romstasjonen. Den går rundt jorda på omtrent 92 minutter, rundt 420 km over bakken.",
      "The International Space Station. It goes round the Earth in about 92 minutes, some 420 km above the ground.",
    ),
    9,
  ),
  step(
    1,
    "history",
    tr(
      "Slik har det fylt seg opp siden Sputnik i 1957. Rødt er rusk.",
      "How it has filled up since Sputnik in 1957. Red is debris.",
    ),
    26,
  ),
  step(
    2,
    "home",
    tr(
      "Solsystemet: planetene og 39 700 asteroider og kometer, hver i sin ekte bane.",
      "The Solar System: the planets and 39,700 asteroids and comets, each in its real orbit.",
    ),
    8,
  ),
  step(
    2,
    "saturn",
    tr(
      "Saturn, med ringene i riktig størrelse. Månene går rundt i sine målte baner.",
      "Saturn, with its rings at their true size. The moons go round in their measured orbits.",
    ),
    9,
  ),
  step(
    2,
    "apophis",
    tr(
      "Asteroiden Apophis. 13. april 2029 passerer den jorda nærmere enn de geostasjonære satellittene.",
      "The asteroid Apophis. On 13 April 2029 it passes the Earth closer than the geostationary satellites.",
    ),
    9,
  ),
  step(
    2,
    "voyager",
    tr(
      "Voyager 1, skutt opp i 1977. Ingenting menneskene har laget, er lenger unna.",
      "Voyager 1, launched in 1977. Nothing people have made is further away.",
    ),
    8,
  ),
  step(
    3,
    "home",
    tr(
      "Stjernene innenfor 326 lysår, målt av romteleskopet Gaia. Hver prikk er en ekte stjerne.",
      "The stars within 326 light years, measured by the Gaia space telescope. Every dot is a real star.",
    ),
    8,
  ),
  step(
    3,
    "proxima",
    tr(
      "Proxima Centauri, den nærmeste stjernen etter sola, drøyt fire lysår unna.",
      "Proxima Centauri, the nearest star after the Sun, just over four light years away.",
    ),
    8,
  ),
  step(
    3,
    "trappist",
    tr(
      "TRAPPIST-1: sju planeter på størrelse med jorda rundt en liten rød dverg, 41 lysår unna.",
      "TRAPPIST-1: seven Earth-sized planets round a small red dwarf, 41 light years away.",
    ),
    9,
  ),
  step(
    5,
    "home",
    tr(
      "Sentrum av Melkeveien, 27 000 lysår unna. Stjernene går rundt et svart hull på fire millioner solmasser.",
      "The centre of the Milky Way, 27,000 light years away. The stars orbit a black hole of four million solar masses.",
    ),
    9,
  ),
  step(
    5,
    "hole",
    tr(
      "Helt inne ved hullet bøyes lyset fra stjernene bak. I skyggen kommer ingenting ut igjen.",
      "Right by the hole, the light from the stars behind is bent. From the shadow, nothing comes out again.",
    ),
    9,
  ),
  step(
    5,
    "merger",
    tr(
      "To svarte hull som smeltet sammen for 1,3 milliarder år siden. Bølgene i rommet nådde jorda 14. september 2015.",
      "Two black holes that merged 1.3 billion years ago. The waves in space reached the Earth on 14 September 2015.",
    ),
    11,
  ),
  step(
    4,
    "home",
    tr(
      "Ut av Melkeveien. Nabogalaksene, hver med sin målte avstand.",
      "Out of the Milky Way. The neighbouring galaxies, each at its measured distance.",
    ),
    8,
  ),
  step(
    4,
    "andromeda",
    tr(
      "Andromedagalaksen, 2,5 millioner lysår unna. Lyset vi ser, dro omtrent da slekten Homo oppsto.",
      "The Andromeda Galaxy, 2.5 million light years away. The light we see left about when the genus Homo appeared.",
    ),
    9,
  ),
  step(
    4,
    "survey",
    tr(
      "43 507 galakser ut til 2 milliarder lysår: hoper, vegger og tomrom.",
      "43,507 galaxies out to 2 billion light years: clusters, walls and voids.",
    ),
    10,
  ),
  step(
    6,
    "home",
    tr(
      "Galaksehopene: tusenvis av galakser holdt sammen av tyngdekraften, i en sky av glovarm gass. Prikkene er større jo tyngre hopen er.",
      "The galaxy clusters: thousands of galaxies held together by gravity, in a cloud of searing hot gas. The heavier the cluster, the bigger the dot.",
    ),
    9,
  ),
  step(
    6,
    "coma",
    tr(
      "Comahopen, 330 millioner lysår unna. Her fant Fritz Zwicky i 1933 de første sporene av mørk materie.",
      "The Coma Cluster, 330 million light years away. Here, in 1933, Fritz Zwicky found the first traces of dark matter.",
    ),
    9,
  ),
  step(
    6,
    "shapley",
    tr(
      "Shapley-superhopen: 24 hoper som trekker på hele nabolaget vårt, også på Melkeveien.",
      "The Shapley Supercluster: 24 clusters pulling on our whole neighbourhood, the Milky Way too.",
    ),
    10,
  ),
  step(
    7,
    "home",
    tr(
      "Hele det observerbare universet, 46 milliarder lysår i alle retninger. Hver rosa prikk er en kvasar.",
      "The whole observable universe, 46 billion light years in every direction. Every pink dot is a quasar.",
    ),
    10,
  ),
  step(
    7,
    "quasar",
    tr(
      "En av de fjerneste kjente kvasarene. Lyset dro 680 millioner år etter Big Bang.",
      "One of the most distant quasars known. The light left 680 million years after the Big Bang.",
    ),
    9,
  ),
  step(
    7,
    "cmb",
    tr(
      "Ytterst: bakgrunnsstrålingen, lyset fra da universet var 372 000 år gammelt. Lenger kan vi ikke se. Her slutter turen. Utforsk selv.",
      "At the edge: the background radiation, the light from when the universe was 372,000 years old. We cannot see further. The tour ends here. Explore on your own.",
    ),
    13,
  ),
];

/** Follow one atom: a carbon atom in your body, from the Big Bang to you. Inwards, level by
    level, with the same camera actions as the main tour. */
export const ATOM: readonly Step[] = [
  step(
    7,
    "cmb",
    tr(
      "Følg ett karbonatom i kroppen din. 13,8 milliarder år siden: i det første sekundet etter Big Bang blir protonene til. Etter tre minutter er det hydrogen og helium, men ikke ett eneste karbonatom.",
      "Follow one carbon atom in your body. 13.8 billion years ago: in the first second after the Big Bang the protons form. After three minutes there is hydrogen and helium, but not a single carbon atom.",
    ),
    12,
  ),
  step(
    7,
    "quasar",
    tr(
      "Noen hundre millioner år senere tennes de første stjernene og galaksene. Protonene som skal bli atomet ditt, flyter fortsatt rundt som hydrogen og helium i gass.",
      "A few hundred million years later the first stars and galaxies light up. The protons that will become your atom still drift about as hydrogen and helium gas.",
    ),
    11,
  ),
  step(
    6,
    "home",
    tr(
      "Tyngdekraften drar gassen langs trådene i den kosmiske veven, inn mot der galaksene samles. Gassen vår faller mot det som blir Lokalgruppen.",
      "Gravity pulls the gas along the threads of the cosmic web, in towards where the galaxies gather. Our gas falls towards what becomes the Local Group.",
    ),
    10,
  ),
  step(
    4,
    "home",
    tr(
      "Melkeveien vokser seg stor av gass og små galakser den sluker. Over milliarder av år fødes og dør stjerner i skiva, og hver generasjon blander inn tyngre stoffer.",
      "The Milky Way grows big on gas and the small galaxies it swallows. Over billions of years stars are born and die in the disk, and each generation stirs in heavier elements.",
    ),
    11,
  ),
  step(
    3,
    "home",
    tr(
      "Inne i en gammel stjerne, en rød kjempe, blir tre heliumkjerner presset sammen til én karbonkjerne ved 100 millioner grader. Der er atomet ditt. Når stjernen dør, blåser den det ut i rommet.",
      "Inside an old star, a red giant, three helium nuclei are squeezed into one carbon nucleus at 100 million degrees. There is your atom. When the star dies, it blows it out into space.",
    ),
    13,
  ),
  step(
    2,
    "home",
    tr(
      "4,6 milliarder år siden faller en sky av slik gass og støv sammen. Midt i blir sola, rundt den planetene. Atomet ditt havner i den unge jorda.",
      "4.6 billion years ago a cloud of such gas and dust collapses. In the middle the Sun forms, round it the planets. Your atom ends up in the young Earth.",
    ),
    11,
  ),
  step(
    1,
    "home",
    tr(
      "På jorda går karbonet i ring: i stein, i havet, i lufta som CO₂. En plante tok det fra lufta for kanskje et år siden, du spiste den, og nå er det i deg. Du er laget av stjernestøv. Her slutter turen.",
      "On Earth carbon goes round and round: in rock, in the sea, in the air as CO₂. A plant took it from the air perhaps a year ago, you ate it, and now it is in you. You are made of stardust. The tour ends here.",
    ),
    15,
  ),
];

/** The order of the levels on the tour: outwards, so every jump is a zoom out. */
export const ORDER = [1, 2, 3, 5, 4, 6, 7];
