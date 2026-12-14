# ORBIT

Rommet, i nettleseren, i to nivåer så langt:

- **Nivå 1, Jorda:** alt som går i bane rundt jorda, i sanntid. 15 767 aktive satellitter og
  2 697 ruskbiter fra tre kjente hendelser. Klikk et punkt for å se hva det er, hvem som eier
  det, hvor det er nå og når det passerer over deg.
- **Nivå 2, solsystemet** (`sol.html`): planetene, 39 700 asteroider, kometer og objekter i
  Kuiperbeltet, og de virkelige banene til 16 romsonder, fra 1957 til 2050.

![Kloden med alle aktive satellitter, og analysepanelet til høyre](docs/img/aktive.jpg)

Alt regnes ut på din maskin, også posisjonene til alle objektene mange ganger i sekundet.
Grafikken går på skjermkortet ditt (WebGL). Siden er statiske filer og trenger ingen server.

## Nivå 1: hva du kan gjøre

- **Låse et mål.** Klikk et punkt eller søk (⌘K eller /). Du får et sikte, banen tegnet rundt
  jorda, høyde og fart akkurat nå, eier, oppskytingsdato og -sted, og de neste passeringene over
  Oslo. Historien hentes fra Wikipedia, på norsk når artikkelen finnes.
- **Spole i tid.** Sanntid, ×10, ×100 og ×1000, pause, og tilbake til nå.
- **Se rusk.** Bitene fra Kinas antisatellittest i 2007, kollisjonen mellom Iridium 33 og
  Kosmos 2251 i 2009, og Russlands test i 2021, hver i sin farge. Tallene viser hvor mange biter
  som ble sporet og hvor mange som fortsatt er i bane.
- **Norge.** De 19 aktive norskeide satellittene, og hvor mange objekter som er over horisonten
  der du er akkurat nå. Bruker du din egen posisjon, blir den i nettleseren.
- **Filtrere med grafene.** Dra over et høydeintervall, et område i helning mot høyde eller et
  tidsrom, eller klikk en eier. Kloden og de andre grafene følger med.
- **Følge med på neste oppskyting.** Nedtellingen øverst kommer fra Launch Library 2. Klikk den
  for rakett, sted og status.
- **Dele en visning.** Lenker som `#velg=25544` (ISS) eller `#modus=rusk` åpner rett der.

| Rusk fra tre hendelser | Mål låst: ISS |
| --- | --- |
| ![Ruskbitene fra de tre hendelsene, med forklaring](docs/img/rusk.jpg) | ![ISS valgt, med høyde, fart, passeringer og Wikipedia-tekst](docs/img/iss.jpg) |

## Nivå 2: solsystemet

![Hovedbeltet mellom Mars og Jupiter, med grafene over avstand og banehelning](docs/img/sol-smaplaneter.jpg)

- **Småplanetene beveger seg på skjermkortet.** Hver av de 39 700 prikkene har sine
  baneelementer, og skjermkortet løser Keplers ligning for alle sammen flere ganger i sekundet.
- **Grafene viser ekte struktur.** Avstanden fra sola viser hullene i asteroidebeltet der
  Jupiter har tømt banene (Kirkwood-hullene), trojanerne i Jupiters bane og Kuiperbeltet.
  Dra i en graf for å filtrere, som på nivå 1.
- **Planetene** regnes ut fra JPLs tabell for 1800–2050. Lås en planet for avstand fra sola og
  jorda, hvor lenge et signal bruker, masse, radius og Wikipedia-teksten.
- **Romsondene** følger banene JPL har for dem: Voyager, Pioneer, New Horizons, Parker, Juno,
  Cassini og ti til. Banen så langt er sterk, resten svak.
- **Tidslinjen** går fra 1957 til 2050. Dra den til 5. mars 1979 og se Voyager 1 passere
  Jupiter. Fartsknappene går opp til 100 dager i sekundet.
- **Søk** finner planeter, sonder og alle småplanetene (Ceres, Apophis, 1P/Halley, …).
- **Lenker:** `sol.html#velg=-31` (Voyager 1), `#velg=Jupiter`, `#modus=sonder`.

![Voyager 1 låst, 172 AU fra sola, signalet bruker 24 timer](docs/img/sol-voyager.jpg)

## Kjøre den selv

Krever Python 3.13 eller nyere.

```
make setup
make data
make serve
```

Åpne så http://127.0.0.1:8770 (nivå 1) eller http://127.0.0.1:8770/sol.html (nivå 2).
`make data` laster ned kildene til nivå 1 og bygger filene siden leser, `make sol` gjør det samme
for nivå 2.
Dataene i `docs/data/` er med i repoet, så `make serve` alene holder for å se siden. De er fra da
siden ble lagd, og den publiserte siden har nyere data (se under).

CelesTrak gir ikke ut de samme dataene igjen før det er gått to timer. Spør du for ofte, blir du
stengt ute en stund. `make fetch` beholder da den forrige kopien og sier fra.

## Ferske data

Nivå 1 får nye banedata to ganger i døgnet. Nivå 2 endrer seg sakte og bygges for hånd
(`make sol`) innimellom. Jobben `Ferske data`
(`.github/workflows/data.yml`) henter alt på nytt kl. 03.23 og 15.23 UTC, bygger og publiserer
siden. Dataene committes ikke. Ellers ville repoet vokst med flere hundre MB i året.

- **Hvis noe feiler**, publiseres siden med dataene den allerede har, og jobben blir rød, så
  GitHub sender e-post.
- **Hvis de nye dataene ser ufullstendige ut**, brukes de ikke. `orbit/check.py` krever minst
  ni tideler av objektene som er ute nå.
- **Hvis dataene blir mer enn tre dager gamle**, sier siden selv fra nederst til venstre.

Jobben kjører også ved push til `main`, så kodeendringer publiseres. Kommer en push innen to
timer etter forrige henting, sier CelesTrak nei, og siden publiseres med dataene som er ute.

## Slik virker det

1. **`orbit/fetch.py`** laster ned banedata, katalog og navnetabeller fra CelesTrak,
   operatører og artikler fra Wikidata, kommende oppskytinger og kystlinjer fra Natural Earth.
2. **`orbit/build.py`** gjør dette om til fem små JSON-filer i `docs/data/`. Den regner ut
   høyde, helning og baneklasse, setter satellittene i grupper ut fra navnet i katalogen, teller
   ruskbitene per hendelse og lager kurven over objekter i bane fra 1957.
3. **Nettleseren** regner posisjonene med SGP4, samme modell som banedataene er laget for
   (satellite.js i en egen tråd). three.js tegner kloden og punktene, og ECharts tegner grafene.

Nivå 2: **`orbit/sol.py`** henter planettabellen, småplanetene og romsondebanene fra JPL og
fakta fra Wikidata. Sondebanene hentes per dag (Parker og Solar Orbiter hver sjette time) og
tynnes ut slik at rette linjer mellom punktene aldri avviker mer enn 30 000 km fra JPLs bane.
Voyager 1 går fra 26 416 punkter til 434. Regnestykkene i `docs/js/sol/kepler.js` testes mot
posisjoner fra JPL Horizons (`tests/test_sol.py`).

## Tallene

Hentet 14. desember 2026:

- 18 464 objekter på kloden: 15 767 aktive satellitter og 2 697 ruskbiter.
- Av de aktive er 10 548 Starlink.
- I hele katalogen er 35 403 sporede objekter i bane: 20 563 satellitter, 12 525 ruskbiter,
  2 307 rakettrinn og 8 av ukjent type. Kloden viser bare de aktive satellittene
  og rusket fra de tre hendelsene, ikke alt dette.
- 1 392 av objektene har en oppføring i Wikidata med navn, operatør eller artikkel.

Nivå 2, hentet samme dag:

- 39 700 småplaneter av 1 603 751 kjente: 19 994 i hovedbeltet, 8 484 i Kuiperbeltet, 4 812
  jordnære, 4 511 Jupiter-trojanere, 1 145 kentaurer, 610 kometer og 144 andre.
- 20 447 av dem har målt diameter. Størrelsesgrafen viser bare dem.

## Verdt å vite

- **Nøyaktighet:** posisjonene stemmer typisk innen noen kilometer når banedataene er ferske
  (de hentes to ganger i døgnet), og blir dårligere jo eldre de er og jo lenger du spoler.
- **Hva som mangler:** hemmelige satellitter er ikke i den offentlige katalogen, og biter under
  omtrent 10 cm spores ikke.
- **Rusket:** noen biter som fortsatt regnes som i bane, har ingen ferske banedata. De er talt
  med i «fortsatt i bane», men vises ikke på kloden.
- **Gruppene** er satt ut fra navnet i katalogen (for eksempel STARLINK eller NAVSTAR), ikke for
  hånd per satellitt.
- **Wikidata:** når to oppføringer har samme katalognummer (ISS og modulen Zarja), brukes den
  med lavest Q-nummer, og opplysningene blandes aldri.
- **Bakgrunnsstjernene** er pynt, ikke ekte posisjoner.

Nivå 2:

- **Avstander og størrelser er ekte.** På avstand er sola og planetene mindre enn en piksel og
  vises som lysende punkter. Klikk på en, så flyr kameraet dit og følger den, og du kan zoome
  inn til en klode i riktig størrelse, opplyst fra sola. Fargene og stripene er forenklet.
- **Utvalget:** asteroider med absolutt størrelse under 14 (omtrent 5–10 km og større),
  jordnære under 20 (omtrent 300 m og større), alle i Kuiperbeltet og alle kentaurer, og de
  nummererte kometene.
- **Nøyaktighet:** planetene stemmer med JPL Horizons til omtrent en tusendel av avstanden fra
  sola. Småplanetene følger én fast bane fra datoen banen gjelder for, uten dragningen fra
  planetene. Rundt i dag er de nøyaktige, men tiår unna er de omtrentlige.
- **Romsondene etter i dag** er JPLs prognoser.
- **Oppskytingsdatoer:** Wikidata oppgir 1973 for Pioneer 10, mens JPLs bane begynner 3. mars
  1972, som er riktig. Der de to ikke stemmer, viser siden JPLs dato og sier fra.
- **Den gule prikklinja** nær Jupiter-banen er ekte: over 50 biter av kometen
  73P/Schwassmann–Wachmann, som brakk opp i 1995 og 2006.

## Kilder og lisenser

Koden er MIT-lisensiert (se `LICENSE`).

| Hva | Kilde | Vilkår |
| --- | --- | --- |
| Banedata, katalog, eier- og stedskoder | [CelesTrak](https://celestrak.org) | Offentlige data, kreditert her |
| Operatør, bilder, artikkellenker | [Wikidata](https://www.wikidata.org) | CC0 |
| Artikkeltekst (hentes live) | [Wikipedia](https://www.wikipedia.org) | CC BY-SA 4.0 |
| Oppskytinger | [Launch Library 2, The Space Devs](https://thespacedevs.com) | Gratis, med grense på antall kall |
| Kystlinjer og Norges grense | [Natural Earth](https://www.naturalearthdata.com) | Fritt (public domain) |
| Planetene (nivå 2) | [JPL, Approximate Positions of the Planets](https://ssd.jpl.nasa.gov/planets/approx_pos.html) | NASA/JPL, kreditert her |
| Småplanetene (nivå 2) | [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_query.html) | NASA/JPL, kreditert her |
| Romsondebaner (nivå 2) | [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) | NASA/JPL, kreditert her |
| 3D-grafikk | [three.js](https://threejs.org) 0.183.2 | MIT |
| Baneberegning | [satellite.js](https://github.com/shashwatak/satellite-js) 5.0.0 | MIT |
| Grafer | [Apache ECharts](https://echarts.apache.org) 5.6.0 | Apache 2.0 |
| Skrift | Inter og JetBrains Mono | SIL OFL 1.1 |

three.js er låst til 0.183.2, siste versjon som virker i litt eldre nettlesere. Lisensfilene til bibliotekene og skriftene ligger ved siden av dem i `docs/vendor/` og
`docs/fonts/`.

## Videre

Hvert nivå har samme oppsett: noe du kan låse, en mappe med fakta, tid du kan spole i og
koblede grafer.

- **Nivå 3, stjernene:** et ekte stjernekart og kjente eksoplaneter (ESA Gaia, NASA Exoplanet
  Archive).
- **Nivå 4, galaksene:** nabogalaksene og den store strukturen.
