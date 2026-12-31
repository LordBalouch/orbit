/* ORBIT, theme: the distance ladder. The words for each rung, in Norwegian and English. */

import type { Bilingual } from "../shared/pages.ts";
import type { RungKey } from "./ladder.ts";

interface RungText {
  short: Bilingual;
  name: Bilingual;
  reach: Bilingual;
  /** Paragraphs, in Norwegian and in English. */
  text: readonly [readonly string[], readonly string[]];
  note: Bilingual;
}

export const RUNG_TEXT: Record<RungKey, RungText> = {
  ancient: {
    short: ["Antikken", "Antiquity"],
    name: ["Skygger og halvmåne", "Shadows and the half Moon"],
    reach: ["Jorda, Månen og Sola", "The Earth, the Moon and the Sun"],
    text: [
      [
        "Rundt 240 f.Kr. hørte Eratosthenes i Alexandria at sola sto rett over en brønn i Syene (Aswan) ved middag midt på sommeren. Samme dag kastet en stang i Alexandria skygge: 7,2 grader, en femtiendedel av en sirkel.",
        "Byene lå 5 000 stadier fra hverandre, så hele jorda måtte være 50 × 5 000 = 250 000 stadier rundt. Var en stadie 157,5 meter, blir det 39 400 km. I dag vet vi 40 075.",
        "Aristarkhos fra Samos målte vinkelen mellom Månen og Sola ved halvmåne. Han fikk 87 grader, og da er Sola 19 ganger lenger unna enn Månen. Den riktige vinkelen er 89,85 grader, og Sola er 390 ganger lenger unna. Metoden var riktig, men vinkelen var umulig å måle så nøyaktig med øyet.",
        "Hipparkhos brukte jordskyggen under en måneformørkelse og fikk at Månen er rundt 60 jordradier unna. Det er nesten helt riktig.",
      ],
      [
        "Around 240 BC Eratosthenes in Alexandria heard that the Sun stood straight above a well in Syene (Aswan) at noon in midsummer. On the same day a stick in Alexandria cast a shadow: 7.2 degrees, a fiftieth of a circle.",
        "The towns lay 5,000 stadia apart, so the whole Earth had to be 50 × 5,000 = 250,000 stadia round. If a stadion was 157.5 metres, that is 39,400 km. Today we know 40,075.",
        "Aristarchus of Samos measured the angle between the Moon and the Sun at half Moon. He got 87 degrees, which puts the Sun 19 times further away than the Moon. The true angle is 89.85 degrees, and the Sun is 390 times further. The method was right, but the angle was impossible to measure that finely by eye.",
        "Hipparchus used the Earth's shadow in a lunar eclipse and found the Moon to be about 60 Earth radii away. That is almost exactly right.",
      ],
    ],
    note: [
      "Vinklene hos Eratosthenes er tegnet tre ganger større enn de er, så de synes. Ved halvmåne er Sola utenfor tegningen; pila peker dit.",
      "Eratosthenes' angles are drawn three times larger than they are, so they can be seen. At half Moon the Sun is off the drawing; the arrow points to it.",
    ],
  },
  transit: {
    short: ["Venus", "Venus"],
    name: ["Venuspassasjen", "The transit of Venus"],
    reach: ["Sola og planetene", "The Sun and the planets"],
    text: [
      [
        "I 1716 foreslo Edmond Halley å bruke Venus til å måle avstanden til sola. Når Venus går over solskiva, ser observatører langt fra hverandre på jorda den gå langs litt ulike spor. Avstanden mellom sporene og grunnlinja mellom observatørene gir avstanden.",
        "3. juni 1769 sto Maximilian Hell og János Sajnovics i Vardø, invitert av den dansk-norske kongen. James Cook målte den samme passasjen fra Tahiti. I 1824 regnet Johann Encke sammen målingene fra 1761 og 1769 og fikk 153 millioner km.",
        "Venus ser ut til å henge fast i kanten av sola når den går inn og ut, «den svarte dråpen», så tidene ble usikre. Først radarekko fra Venus i 1961 slo avstanden fast mye mer nøyaktig.",
        "Med avstanden til sola kjent ga Keplers tredje lov avstanden til alle planetene, for omløpstidene visste man allerede.",
      ],
      [
        "In 1716 Edmond Halley suggested using Venus to measure the distance to the Sun. When Venus crosses the Sun's disc, observers far apart on the Earth see it move along slightly different chords. The gap between the chords and the baseline between the observers give the distance.",
        "On 3 June 1769 Maximilian Hell and János Sajnovics stood in Vardø, invited by the king of Denmark-Norway. James Cook measured the same transit from Tahiti. In 1824 Johann Encke combined the measurements from 1761 and 1769 and got 153 million km.",
        "Venus seems to stick to the edge of the Sun as it enters and leaves, \u201cthe black drop\u201d, so the times were uncertain. Only radar echoes from Venus in 1961 pinned the distance down far more precisely.",
        "With the distance to the Sun known, Kepler's third law gave the distance to every planet, since their periods were already known.",
      ],
    ],
    note: [
      "Sporene er tegnet åtte ganger lenger fra hverandre enn de er, og Venus står der siktelinjene krysser. Regningen er forenklet: grunnlinja mellom observatørene er satt til 10 000 km sett fra sola.",
      "The chords are drawn eight times further apart than they are, and Venus is where the sight lines cross. The sums are simplified: the baseline between the observers is set to 10,000 km as seen from the Sun.",
    ],
  },
  laser: {
    short: ["Laser", "Laser"],
    name: ["Laser og radar", "Laser and radar"],
    reach: ["Månen og planetene", "The Moon and the planets"],
    text: [
      [
        "Send lys ut og tid ekkoet. Lyset går 299 792 km i sekundet, så tiden fram og tilbake gir avstanden.",
        "Observatorier skyter laser mot speilene som Apollo 11, 14 og 15 og to sovjetiske kjøretøy satte ut, og måler avstanden til Månen på millimeteren. Slik vet vi at Månen fjerner seg 3,8 cm i året.",
        "Radarekko fra Venus i 1961 ga avstanden til sola, den astronomiske enheten: 149 597 870,7 km. Alle trinnene over står på den.",
      ],
      [
        "Send light out and time the echo. Light travels 299,792 km a second, so the time out and back gives the distance.",
        "Observatories fire lasers at the mirrors left by Apollo 11, 14 and 15 and two Soviet rovers, and measure the distance to the Moon to the millimetre. That is how we know the Moon is moving away by 3.8 cm a year.",
        "Radar echoes from Venus in 1961 gave the distance to the Sun, the astronomical unit: 149,597,870.7 km. Every rung above stands on it.",
      ],
    ],
    note: [
      "Jorda og Månen er tegnet i riktig skala og avstand. Pulsen går i ekte fart.",
      "The Earth and the Moon are drawn to scale, at the right distance. The pulse moves at its real speed.",
    ],
  },
  parallax: {
    short: ["Parallakse", "Parallax"],
    name: ["Parallakse", "Parallax"],
    reach: [
      "De nærmeste stjernene, ut til titusener av lysår",
      "The nearest stars, out to tens of thousands of light years",
    ],
    text: [
      [
        "Hold en finger foran ansiktet og blunk med ett øye av gangen: fingeren hopper mot bakgrunnen. Jorda flytter seg 300 millioner km på et halvt år, og da hopper de nære stjernene litt mot de fjerne.",
        "Vinkelen og grunnlinja fra radaren gir avstanden med ren geometri. Den første ble målt i 1838, av Friedrich Bessel. Romteleskopet Gaia har målt parallaksen til nesten 1,5 milliarder stjerner, og stjernene på nivå 3 har avstandene sine derfra.",
      ],
      [
        "Hold a finger in front of your face and blink one eye at a time: the finger jumps against the background. The Earth moves 300 million km in half a year, and the nearby stars jump a little against the distant ones.",
        "The angle and the baseline from radar give the distance by plain geometry. The first was measured in 1838, by Friedrich Bessel. The Gaia space telescope has measured the parallax of almost 1.5 billion stars, and the stars on level 3 have their distances from it.",
      ],
    ],
    note: [
      "Ikke i skala: vinglingen er sterkt forstørret.",
      "Not to scale: the wobble is greatly enlarged.",
    ],
  },
  cepheids: {
    short: ["Cepheider", "Cepheids"],
    name: ["Cepheider", "Cepheids"],
    reach: [
      "Melkeveien og nabogalaksene, ut til 100 millioner lysår",
      "The Milky Way and the nearby galaxies, out to 100 million light years",
    ],
    text: [
      [
        "Noen gule kjempestjerner puster: de blir større og lysere og mindre igjen, i fast takt. I 1912 fant Henrietta Leavitt at jo langsommere de pulserer, jo lysere er de egentlig.",
        "Takten gir den sanne lysstyrken, og hvor svak stjernen ser ut, gir avstanden. De nærmeste Cepheidene er målt med parallakse, så trinnet står på trinnet under.",
        "Med en Cepheide i Andromeda, V1, viste Edwin Hubble i 1923 at Andromeda ligger langt utenfor Melkeveien. Universet var mye større enn noen hadde trodd.",
      ],
      [
        "Some yellow giant stars breathe: they grow bigger and brighter and shrink again, at a steady beat. In 1912 Henrietta Leavitt found that the slower they pulse, the brighter they truly are.",
        "The beat gives the true brightness, and how faint the star looks gives the distance. The nearest Cepheids are measured by parallax, so this rung stands on the one below.",
        "With a Cepheid in Andromeda, V1, Edwin Hubble showed in 1923 that Andromeda lies far outside the Milky Way. The universe was much bigger than anyone had thought.",
      ],
    ],
    note: [
      "Hubble fikk 900 000 lysår. Først i 1952 fant Walter Baade at det finnes to slags Cepheider, og avstanden ble mer enn doblet.",
      "Hubble got 900,000 light years. Only in 1952 did Walter Baade find that there are two kinds of Cepheid, and the distance more than doubled.",
    ],
  },
  supernovae: {
    short: ["Supernovaer", "Supernovae"],
    name: ["Supernovaer", "Supernovae"],
    reach: ["Ut til ti milliarder lysår", "Out to ten billion light years"],
    text: [
      [
        "En hvit dverg som stjeler gass fra en nabostjerne, eksploderer når den når omtrent 1,4 solmasser. Derfor lyser disse supernovaene, type Ia, nesten like sterkt hver gang: en stund like sterkt som en hel galakse.",
        "De kalibreres i galakser der vi har målt Cepheider. I 1998 viste to lag at de fjerne supernovaene er svakere enn de skulle vært: universet utvider seg stadig fortere. Det ga Nobelprisen i 2011 og navnet mørk energi.",
      ],
      [
        "A white dwarf that steals gas from a neighbouring star explodes when it reaches about 1.4 solar masses. So these supernovae, type Ia, shine almost equally bright every time: for a while as bright as a whole galaxy.",
        "They are calibrated in galaxies where we have measured Cepheids. In 1998 two teams showed that the distant supernovae are fainter than they should be: the universe is expanding ever faster. That won the Nobel Prize in 2011 and the name dark energy.",
      ],
    ],
    note: [
      "Lysstyrken faller med kvadratet av avstanden: dobbelt så langt unna er fire ganger svakere.",
      "Brightness falls with the square of the distance: twice as far is four times fainter.",
    ],
  },
  redshift: {
    short: ["Rødforskyvning", "Redshift"],
    name: ["Rødforskyvning", "Redshift"],
    reach: ["Hele det synlige universet", "The whole visible universe"],
    text: [
      [
        "Lyset fra fjerne galakser er strukket: linjene i spekteret er flyttet mot rødt. Georges Lemaître (1927) og Edwin Hubble (1929) fant at jo lenger unna en galakse er, jo mer strukket er lyset. Rommet selv utvider seg, og lyset strekkes med det.",
        "Når sammenhengen er kalibrert med supernovaer, holder det å måle spekteret. Slik har kartene med millioner av galakser fått avstandene sine, også de 43 507 galaksene på nivå 4.",
      ],
      [
        "The light from distant galaxies is stretched: the lines in the spectrum have moved towards red. Georges Lemaître (1927) and Edwin Hubble (1929) found that the further away a galaxy is, the more its light is stretched. Space itself is expanding, and the light is stretched with it.",
        "Once the relation is calibrated with supernovae, measuring the spectrum is enough. That is how the maps of millions of galaxies got their distances, including the 43,507 galaxies on level 4.",
      ],
    ],
    note: [
      "Avstanden er der galaksen er nå. Den regnes med Planck-verdiene, som på nivå 5 og 6.",
      "The distance is where the galaxy is now. It is worked out with the Planck values, as on levels 5 and 6.",
    ],
  },
  ruler: {
    short: ["Linjalen", "The ruler"],
    name: ["Den kosmiske linjalen", "The cosmic ruler"],
    reach: ["Fra en halv milliard lysår til kanten", "From half a billion light years to the edge"],
    text: [
      [
        "Det unge universet var en glovarm suppe der lydbølger gikk gjennom. Da det ble gjennomsiktig etter 372 000 år, frøs bølgene fast: en linjal som i dag er 480 millioner lysår lang.",
        "Den ser vi som størrelsen på flekkene i bakgrunnsstrålingen, og galaksene ligger litt oftere akkurat så langt fra hverandre. Linjalen er regnet fra fysikk, ikke fra trinnene under.",
        "Den gir en egen vei til hvor fort universet vokser: 67,4 km/s per megaparsec. Stigen, trinn for trinn, gir 73,0. Forskjellen er større enn usikkerheten, og ingen vet ennå hvorfor. Det kalles Hubble-spenningen.",
      ],
      [
        "The young universe was a searing soup that sound waves travelled through. When it became transparent after 372,000 years, the waves froze: a ruler that is 480 million light years long today.",
        "We see it as the size of the spots in the background radiation, and galaxies are a little more often exactly that far apart. The ruler is worked out from physics, not from the rungs below.",
        "It gives its own answer for how fast the universe grows: 67.4 km/s per megaparsec. The ladder, rung by rung, gives 73.0. The difference is bigger than the uncertainty, and nobody knows why yet. It is called the Hubble tension.",
      ],
    ],
    note: [
      "Ringene i kartet er tegnet for å vise ideen. I ekte kart synes linjalen bare i statistikken over millioner av galakser.",
      "The rings in the map are drawn to show the idea. In real maps the ruler only shows in the statistics of millions of galaxies.",
    ],
  },
};
