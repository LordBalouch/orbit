PY := .venv/bin/python

.PHONY: setup fetch build data sol sol-fetch sol-build stjerner stjerner-fetch stjerner-build galaxies galaxies-fetch galaxies-build black-holes black-holes-fetch black-holes-build cosmos cosmos-fetch cosmos-build vaer hav moter serve test lint fmt

setup:
	python3 -m venv .venv && .venv/bin/pip install -q -r requirements-dev.txt

# Download the sources to data/raw/ (CelesTrak refuses the same data again within two hours).
fetch:
	$(PY) -m orbit.fetch

# Turn the downloads into the files the page reads (docs/data/).
build:
	$(PY) -m orbit.build

data: fetch build

# Level 2, the solar system: JPL (planets, small bodies, spacecraft) and Wikidata. The result is
# committed; run it now and then, not on a schedule.
sol-fetch:
	$(PY) -m orbit.sol fetch

sol-build:
	$(PY) -m orbit.sol build

sol: sol-fetch sol-build

# Level 3. The Gaia download takes a few minutes; `stjerner-build` alone rebuilds from it.
stjerner-fetch:
	$(PY) -m orbit.stjerner fetch

stjerner-build:
	$(PY) -m orbit.stjerner build

stjerner: stjerner-fetch stjerner-build

# Level 4.
galaxies-fetch:
	node pipeline/galaxies.ts fetch

galaxies-build:
	node pipeline/galaxies.ts build

galaxies: galaxies-fetch galaxies-build

# The black holes: S stars, black holes in the Milky Way and other galaxies, and the mergers.
black-holes-fetch:
	node pipeline/black-holes.ts fetch

black-holes-build:
	node pipeline/black-holes.ts build

black-holes: black-holes-fetch black-holes-build

# Levels 5 and 6, the clusters and the observable universe. The quasar catalogue is 43 MB.
cosmos-fetch:
	node pipeline/cosmos.ts fetch

cosmos-build:
	node pipeline/cosmos.ts build

cosmos: cosmos-fetch cosmos-build

# Level 1: wind, temperature and rain over the Earth from GFS, for the next day.
vaer:
	$(PY) -m orbit.vaer

# Level 1: the sea surface temperature and the sea ice from NOAA Coral Reef Watch, today.
hav:
	$(PY) -m orbit.hav

# Level 1: close approaches over the next week and what falls down soon, from CelesTrak.
moter:
	$(PY) -m orbit.moter

# The pages on http://127.0.0.1:8770/orbit/ (Astro's dev server; `npm run build` makes dist/).
serve:
	npm run dev

test:
	$(PY) -m pytest

lint:
	.venv/bin/ruff check . && .venv/bin/ruff format --check .

fmt:
	.venv/bin/ruff format . && .venv/bin/ruff check --fix .
