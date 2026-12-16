# Øktnotat for ORBIT

Sist oppdatert: 2026-12-16 (kveld)

Denne filen er hukommelsen til prosjektet. Claude sin egen hukommelse og samtaleloggen ligger
bare på maskinen der økten kjørte, så alt en ny økt trenger for å fortsette, skal stå her.
Les hele filen før du gjør noe. Oppdater den underveis og på slutten av hver økt (se
`CLAUDE.md`).

## Hvor vi slapp

- **Publisert:** alt til og med PR #6, «Lyd i hele ORBIT, og to småfeil», merget 2026-12-16
  (`e9e858c`). PR #5 (tidsmaskin, jorda og sola, guidet tur) ble merget samme dag. Siden er
  live på https://lordbalouch.github.io/orbit/.
- **Under arbeid:** to nye nivåer på grenen `universet` (se Neste steg).

## Neste steg

1. **Nivå 5 · Hopene og nivå 6 · Universet** (brukeren ba om dem 2026-12-16, «one go»):
   - *Hopene* (`hoper.html`): galaksehoper med målt masse (MCXC, røntgen, 1 743 hoper, og
     Planck PSZ2) og superhoper (MSCC, Chow-Martínez mfl. 2014, 601 superhoper av Abell-hoper).
     Kjente superhoper navngis ut fra en kjent medlemshop (Shapley: A3558, Corona Borealis:
     A2065, Herkules: A2151, Perseus–Fiskene: A0426, Coma: A1656, Horologium–Reticulum: A3266).
   - *Universet* (`universet.html`): det observerbare universet, med galaksene, hopene og
     kvasarene fra SDSS DR16Q (VII/289, utvalg) i riktig avstand, og bakgrunnsstrålingen som
     et skall ytterst (WMAP 9 år, NASA, offentlig eiendom, Mollweide-bildet regnes om i
     shaderen).
   - Menyen blir 1–6 og så Svarte hull til slutt som tema. Zoomen går 4 → 5 → 6, og turen
     forlenges ut til universet.
   - VizieR-speilet `vizier.idia.ac.za` svarte 2026-12-16 da de andre ikke gjorde det.
2. **LinkedIn-utkast** når brukeren er fornøyd. Turen er tenkt som opptaket til det.

## Åpne spørsmål

- **Lyden** (romlyden fra PR #6 og «▶ To oktaver opp» på siden om svarte hull) er målt i
  testnettleseren, men ikke hørt av noen. Brukeren må lytte.
- **Claude Code på Mac-minien** er Intel-versjonen (`~/.local/bin/claude` peker på en x86_64-fil)
  og kjører gjennom Rosetta, derfor varselet «CPU lacks AVX support». Bør installeres på nytt
  som arm64. Ikke gjort.

## Beslutninger og hvorfor

- **Formål:** ORBIT er en del av en portefølje som skal imponere arbeidsgivere. Brukeren ville
  ha noe futuristisk og sci-fi med spillfølelse og interaktive grafer, gratis, som kjører på
  den besøkendes skjermkort.
- **three.js og WebGL2, ikke en spillmotor (Unity, Godot) eller WebGPU** (2026-12-16).
  Brukeren spurte om en spillmotor for kulere effekter. Brukerens nettleser er Chrome 90, som
  ikke kan kjøre WebGPU, og WebGL2 gir effektene vi trenger. Brukeren godtok.
- **three.js er låst til 0.183.2.** Nyere versjoner bruker språktrekk Chrome 90 ikke tåler.
- **Fire sider, ikke én** (2026-12-16). Warp-overgangen dekker innlastingen, så det ser ut som
  én zoom. Hvert nivå beholder grafene og lenkene sine, og vi slapp å skrive om rundt 3 500
  linjer.
- **Effektene forandrer aldri dataene.** Det som er pynt og ikke data, står på siden, i «Om
  dataene» og i README.
- **Tidsmaskinen bygges fra katalogen, ikke fra Space-Track** (2026-12-16). Katalogen gir riktig
  antall, høyde og helning, men ikke hvor på banen hvert objekt var, så det spres tilfeldig og
  står på siden. Space-Track ville gitt ekte historiske baner, men krever konto og vilkårene
  begrenser videreformidling.
- **Dataene committes ikke.** Jobben «Ferske data» henter og publiserer to ganger i døgnet
  (03.23 og 15.23 UTC) og ved push til `main`. Ellers ville repoet vokst med hundrevis av MB i
  året. `orbit/check.py` stopper ufullstendige data.
- **Ferske data er viktig** for brukeren.
- **Mobil er ikke viktig nå** (brukeren, 2026-12-14).
- **LinkedIn venter** til alt er ferdig.
- **Lyd** (2026-12-16): alt lages i nettleseren (Web Audio), ingen lydfiler. Av til brukeren slår
  den på, og valget huskes i localStorage. Nettlesere starter ikke lyd før et klikk eller en
  tast på siden, så etter warp starter romlyden ved første klikk.
- **Nivå 5 og 6, og menyen** (2026-12-16): brukeren ville ha hopene etter galaksene og før svarte
  hull, og det observerbare universet til slutt. Svarte hull er et tema, ikke et nivå, så det
  står sist i menyen, og zoomen går 1–6.
- **Øktnotatet** (2026-12-16): denne filen og regelen i `CLAUDE.md` ble laget fordi en økt ble
  borte. Den var startet i feil mappe og var usynlig for `claude --resume` fra `~/kode/orbit`.
  Bare GitHub følger med overalt. Push som bare endrer `docs/okter.md` eller `CLAUDE.md`,
  starter ikke «Ferske data», så notatene ikke henter fra CelesTrak hver gang.

## Slik jobber vi

- Alt skrives på norsk: kode-kommentarer kan være engelske, men tekst på siden, README,
  commit-meldinger og svar til brukeren er norsk.
- Ny funksjonalitet bygges på en egen gren. Når brukeren sier «publiser», pusher Claude,
  åpner PR, venter på grønn CI og merger (slik PR #3 og #4 ble gjort).
- «One go» fra brukeren betyr: gjør alt i én runde uten å stoppe for spørsmål.
- Brukeren ser på resultatet i nettleseren og sender skjermbilder. Claude tar egne
  skjermbilder før commit.
- Pages-miljøet godtar bare `main`, så endringer i workflowene prøves via PR og merge.

## Tekniske fallgruver

- **CelesTrak:** ikke hent samme gruppe innen to timer, ellers blir du stengt ute en stund
  (403). Bruk en generisk User-Agent.
- **Gaia-arkivet** stopper ved 50 000 rader uten MAXREC. `orbit/stjerner.py` sjekker antallet.
- **JPLs tabell over månebaner** ga feil for Saturn og Uranus, derfor samples månene fra
  Horizons.
- **NASAs gamle bildeadresser** (eoimages) er døde. Bruk assets.science.nasa.gov eller
  Wikimedia Commons.
- **VizieR** har speil som faller ut. Nedlastingen prøver dem etter tur.
- **Node-testene** sender skriptet på stdin, fordi Linux tillater maks 128 KB per argument.
- **Skjermbilder:** headless `--screenshot` henger med ekte data. Start Chrome med
  `--remote-debugging-port` og bruk CDP `Page.captureScreenshot`.
- **Warp-animasjonen** hoppes over for roboter. For å teste den må CDP overstyre User-Agent og
  sette `navigator.webdriver` til false.
- **Lokal server:** `make serve` på port 8770.

## Hvor øktene har kjørt

| Dato | Maskin | Mappe | Merknad |
| --- | --- | --- | --- |
| 2026-12-14 – 2026-12-16 | Mac mini (Apple M4) | `~/kode/lordbb-journal` | Hele ORBIT fram til `tur` ble bygd i én lang økt som var startet i journalmappen. Samtalefilen (222 MB) ligger under journalprosjektet i `~/.claude/projects/`. |
| 2026-12-16 | Mac mini (Apple M4) | `~/kode/orbit` | Ny økt fra VS Code. Laget dette notatet og `CLAUDE.md`, pushet `tur` som sikkerhetskopi. |

Neste økt skal startes fra `~/kode/orbit`.

## Logg

Nyeste først. Én linje eller to per økt: hva som ble gjort og besluttet.

- **2026-12-16 (Mac mini, `~/kode/orbit`, forts.):** publiserte `tur` (PR #5), lyd og to småfeil
  (PR #6: «år 2027» på nivå 3, navneklump på nivå 2). Startet nivå 5 og 6.
- **2026-12-16 (Mac mini, `~/kode/orbit`):** laget `docs/okter.md` og `CLAUDE.md` med regelen om
  øktnotat. «Ferske data» hopper nå over push som bare endrer notatene. Pushet grenen `tur`
  som sikkerhetskopi uten PR.
- **2026-12-16 (Mac mini, journalmappen):** warp-zoom og Svarte hull publisert (PR #4). Deretter
  tidsmaskin, jorda og sola og guidet tur på grenen `tur`.
- **2026-12-15:** nivå 2–4 publisert (PR #3).
- **2026-12-14:** nivå 1 publisert, og jobben «Ferske data» satt opp (PR #1 og #2).
