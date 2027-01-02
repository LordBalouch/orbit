.PHONY: life calendar-small setup fetch build data places plates magnetic seasons geoid climate eclipses solar-system solar-system-fetch solar-system-build near jwst mars space-weather comets stars stars-fetch stars-build galaxies galaxies-fetch galaxies-build black-holes black-holes-fetch black-holes-build cosmos cosmos-fetch cosmos-build yesterday weather sea encounters earth-now serve test lint fmt typecheck

setup:
	npm ci

# Level 1: download the sources to data/raw/earth/ (CelesTrak refuses the same data again within
# two hours), and turn them into the files the page reads (public/data/earth/).
fetch:
	node pipeline/earth.ts fetch

build:
	node pipeline/earth.ts build

data: fetch build

# Level 1, static: the countries and cities (Natural Earth) and the coming eclipses (NASA). Run
# by hand now and then.
places:
	node pipeline/places.ts fetch && node pipeline/places.ts build

# The plate boundaries (PB2002) and the coastlines back to Pangaea (GPlates). Static.
plates:
	node pipeline/plates.ts fetch && node pipeline/plates.ts build

# The coefficients of the magnetic field (IGRF), new every five years. Static.
magnetic:
	node pipeline/magnetic.ts fetch && node pipeline/magnetic.ts build

# The climate since 1880 (GISTEMP via NOAA PSL), CO2 and the Arctic sea ice. Changes monthly.
climate:
	node pipeline/climate.ts

# The geoid (EGM2008, via GeographicLib) for «Potetjorda». Static.
geoid:
	node pipeline/geoid.ts fetch && node pipeline/geoid.ts build

# The twelve monthly Blue Marble pictures (NASA, 2004) for the seasons in «Lys», 2048×1024.
# Static. Scales with sips, so it runs on macOS.
BMNG = https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry
MONTHS = january february march april may june july august september october november december
seasons:
	mkdir -p public/img/earth/seasons
	i=1; for name in $(MONTHS); do mm=$$(printf %02d $$i); out=public/img/earth/seasons/$$mm.jpg; \
	  curl -sf -A orbit-data -o $$out "$(BMNG)/$$name/world.topo.bathy.2004$$mm.3x5400x2700.jpg" && \
	  sips -s format jpeg -s formatOptions 70 -z 1024 2048 $$out --out $$out >/dev/null; \
	  i=$$((i+1)); done

eclipses:
	node pipeline/eclipses.ts fetch && node pipeline/eclipses.ts build

# Level 2, the solar system: JPL (planets, small bodies, spacecraft) and Wikidata. The result is
# committed; run it now and then, not on a schedule.
solar-system-fetch:
	node pipeline/solar-system.ts fetch

solar-system-build:
	node pipeline/solar-system.ts build

solar-system: solar-system-fetch solar-system-build

# Level 2, near Earth (NASA Sentry and CAD) and the James Webb schedule: daily in "Ferske data".
near:
	node pipeline/solar-system.ts near

jwst:
	node pipeline/jwst.ts

# Level 2: the weather in Gale crater and the rovers' routes, daily in "Ferske data".
mars:
	node pipeline/mars.ts

# Level 2: the Sun's ejections (NASA DONKI) and today's sunspots (SDO), daily in "Ferske data".
space-weather:
	node pipeline/space-weather.ts

comets:
	node pipeline/comets.ts

# The Earth's transit zone for «Liv i rommet», from the star map. Run after `stars-build`.
life:
	node pipeline/life.ts

# Level 3. The Gaia download takes a few minutes; `stars-build` alone rebuilds from it.
stars-fetch:
	node pipeline/stars.ts fetch

stars-build:
	node pipeline/stars.ts build

stars: stars-fetch stars-build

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

# Level 1, daily: yesterday's picture of the Earth (NASA GIBS), wind, temperature and rain from
# GFS for the next day, the sea surface temperature and the sea ice from NOAA Coral Reef Watch,
# and close approaches over the next week and what falls down soon, from CelesTrak.
yesterday:
	node pipeline/yesterday.ts

weather:
	node pipeline/weather.ts

sea:
	node pipeline/sea.ts

encounters:
	node pipeline/encounters.ts

# Level 1, daily: the natural events (NASA EONET) and the latest pictures of the whole Earth
# (NASA EPIC), so the page need not ask NASA on every visit.
earth-now:
	node pipeline/earth-now.ts

# The pages on http://127.0.0.1:8770/orbit/ (Astro's dev server; `npm run build` makes dist/).
serve:
	npm run dev

test:
	npm test

lint:
	npm run lint && npm run format:check

typecheck:
	npm run typecheck

fmt:
	npm run format

# Small copies (640 px) of the calendar's month pictures, for the year on one page, where twelve
# show at once. The large ones are for a month on its own. Scales with sips, so it runs on macOS.
calendar-small:
	mkdir -p public/img/calendar/small
	for f in public/img/calendar/*.jpg; do sips -Z 640 -s formatOptions 60 "$$f" --out public/img/calendar/small/ >/dev/null; done
