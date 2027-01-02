# ORBIT

## Regel nummer én: øktnotatet `docs/okter.md`

Hukommelsen din og samtaleloggen ligger bare på maskinen der økten kjører. Det eneste som
følger med overalt, er GitHub. Derfor:

1. **Les `docs/okter.md` først i hver økt**, før du gjør noe annet.
2. **Oppdater den underveis** etter hver viktig beslutning, og commit og push med én gang, så
   lite går tapt hvis økten faller ut midt i noe.
3. **Oppdater den på slutten av hver økt**, commit og push. Det gjelder også når vi bare har
   snakket og ikke skrevet kode. Skriv hvor vi slapp, hva som ble besluttet og hvorfor, neste
   steg, åpne spørsmål, dato, og hvor økten kjørte (maskin og mappe). Skriv så en helt ny økt
   uten tilgang til samtalen kan fortsette bare ved å lese filen.
4. **Notatet går rett til `main`.** Sjekk med `git log origin/main` at det har landet, og si fra
   til brukeren.
5. **Push også arbeidsgrenen** på slutten av økten, så koden ikke bare ligger på én maskin. Det
   publiserer ingenting. Bare `main` publiseres.

Fra en arbeidsgren:

```
git fetch origin
git switch main && git pull --ff-only
# rediger docs/okter.md
git add docs/okter.md && git commit -m "Øktnotat: …" && git push origin main
git log origin/main -1 --oneline
git switch - && git rebase main   # grenen er ikke pushet; ellers git merge main
```

Push som bare endrer `docs/okter.md` eller `CLAUDE.md`, starter ikke jobben «Ferske data».

## Prosjektet kort

- Rommet i nettleseren i seks nivåer pluss svarte hull, statiske sider i `docs/`, publisert
  med GitHub Pages fra `main`. Se `README.md` for alt om innhold, data og kilder.
- Siden er på norsk og engelsk (språkknapp). README, commit-meldinger og svar til brukeren
  skrives på norsk.
- Node 24, Astro, TypeScript (strict, `erasableSyntaxOnly`). `make setup` (npm ci), `make serve`
  (port 8770), `make data`. Typer: `npm run typecheck`. Tester: `npm test` (vitest). Lint:
  `npm run lint` (oxlint, advarsler stopper CI) og `npm run format:check` (oxfmt). Død kode:
  `npx fallow dead-code`. CI kjører alle disse pluss `npm run build`.
- three.js er låst til 0.183.2 (brukerens Chrome 90).
- Ny funksjonalitet på egen gren, i små biter som pushes med én gang. Fra 2026-12-16 publiserer
  Claude hvert ferdige steg selv (PR, grønn CI, merge).
