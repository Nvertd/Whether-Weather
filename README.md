# Whether Weather

Snow, rain or a mix, hour by hour and at every altitude of the mountain.

**[Open the page](https://nvertd.github.io/Whether-Weather/)**, on a phone or a computer. It is free and needs no account.

![Happo One in the light theme: the 3D mountain with the temperature and fog chance at each altitude, the snow line and the freezing level, and the snow of the last 24 hours](docs/pictures/now.webp)

A resort is often wet at the base and white at the top. Most forecasts give one answer for the whole place. This page works out rain, slush or snow for three to five altitudes of each resort, and also tells what the snow on the ground is like.

## What it shows

- **Now:** a 3D model of the resort with temperature and fog chance at each altitude, wind, the snow line and the freezing level. A slider moves all of it up to 14 days ahead.
- **Snow on the ground:** new snow over the past day, 3 days and week, an estimated depth, and the likely surface, such as powder or ice, with the reason in words.
- **Forecast:** 14 days for each altitude. A day opens into a table of temperature range, snow or rain, fog, visibility, wind and snow line: by the hour for three days, then in longer steps.
- **Lifts:** which ones run now, on the 3D model and as a list, with hours, lengths and ride times.
- **Satellite and cameras:** the newest and the last clear Sentinel-2 picture of the slopes, and the live cameras of Happo One.
- **Resort search:** a list and a map, with pins for the ones you like.
- **A link for each resort:** open one and copy the address, like [#nozawa-onsen](https://nvertd.github.io/Whether-Weather/#nozawa-onsen).

It has a dark and a light theme, metric and other units, and speaks English, Japanese and Traditional Chinese.

| ![The 14-day forecast in the dark theme](docs/pictures/forecast.webp) | ![The page on a phone](docs/pictures/phone.webp) |
|---|---|

<sub>The pictures show version 108 with the weather saved on 24 December 2026. Map data © OpenStreetMap contributors, Copernicus, ESA WorldCover.</sub>

## Where it stands

Version 109, 1 January 2027. 32 resorts in Japan can be opened:

| Area | Resorts |
|---|---|
| Hakuba Valley | 10 |
| Shiga Kogen | 18 |
| Madarao Kogen and Tangram | 2, on one shared mountain |
| Nozawa Onsen | 1 |
| Sapporo Teine | 1 |

All 32 have the forecast, their own altitudes, a weather station, the 3D view, lift status and the satellite picture. **Live cameras are the one missing part:** only Happo One has them, and the others say "Unavailable for now". Another 99 Japanese resorts are in the search as "Not available yet". [docs/resort-checklist.md](docs/resort-checklist.md) has the state of each resort.

What to keep in mind:

- Depth and surface are estimates for natural snow. They leave out snowmaking, grooming and drifting, so resorts that make snow report more low on the mountain.
- The second week is only a trend.
- The fog chance still misses more than half of the foggy hours.
- **This is not avalanche or safety advice.** Check with the resort.

## How it got here

| | |
|---|---|
| 24 December 2026 | Versions 1 to 30: the first page, for Happo One alone: 14 days at five altitudes. The 3D mountain, units, resort search, time slider and live lift status came the same day |
| 25 December | Versions 32 to 91: cameras, satellite pictures, snow in centimeters, temperatures corrected by past winters, the map of resorts |
| 25 December | Versions 92 to 100: all of Hakuba Valley and Shiga Kogen with 3D models and lift status, and two more languages |
| 26 December | Versions 101 to 108: corrected temperatures for the other Hakuba resorts, Madarao Kogen, Tangram, Nozawa Onsen and Sapporo Teine, and rain gauges nearer to the slopes |
| 1 January 2027 | Version 109: a link for each resort |

The page's own change log is under Settings.

## Where it is going

The aim is one place to see what falls, and what lies, at each height of any ski mountain. None of this has a date.

- **More resorts:** the 99 that the search already lists.
- **Live cameras** beyond Happo One. This is put off for now.
- **Better readings:** stations and gauges nearer to the slopes, and a fog chance tested on more than December.
- **Beyond Japan:** the map already goes round the world, and very large linked areas can be split over several models.

What stays the same: past temperature, rain and snow start from recorded readings, and a missing reading is never filled with a model's guess, a part without a source says so, and no rule is there only to make numbers look nice. Snowmaking stays out until there are accurate and timely reports of it.

## Run it

It is a static page with no build step and no keys.

```
npm start   # http://localhost:8080
npm test    # needs Node 20 or newer
```

`page.html` is the page to work on: open `http://localhost:8080/page.html`. `index.html` is the one that people open, made before each push by

```
node tools/release.mjs 110   # the version number
```

It copies every file to `assets/` under a name that changes with its content, so a browser never mixes an old script with a new one. To publish, serve this folder from any static host. The web link is served from the branch `happo-one-app`.

The release also writes `sw.js` from `tools/sw.js`, a service worker that keeps the page's own files on the device, so a later visit downloads only what changed. The page itself is always asked for fresh; the saved one stands in without a connection, or after 4 seconds on a weak one. Weather and lift answers are never saved by it. Safari may throw the files away after about a week without a visit. To turn this off, run the release with `off` after the number and push: browsers then remove the worker and its files on the next visit. Keep `sw.js` at its address, because browsers look for updates there.

## Read more

- [docs/how-it-works.md](docs/how-it-works.md): data sources and their limits, the 3D model, and how each number is made, with the tests behind the fog chance ("Fog")
- [docs/temperature.md](docs/temperature.md): temperatures at each altitude, with rules, numbers and tests
- [docs/new-resort.md](docs/new-resort.md): how to add a resort
- [docs/resorts.md](docs/resorts.md): how the resorts were chosen, and sources for their altitudes, stations and links
- [worker/README.md](worker/README.md): the small helper that reads lift pages the browser can't

## Where things are

| File | What it does |
|---|---|
| `resorts/<id>/resort.js` | Everything that only holds for one resort: altitudes, 3D view, lifts, cameras, station and corrections |
| `resorts/<id>/` | Beside it, the resort's 3D model (`model.json`, packed by `tools/pack.mjs` from `model.glb`, read by `js/pack.js`) and two pictures of it without weather (`dark.webp`, `light.webp`), shown until the 3D view is ready |
| `js/start.js` | Starts the resort that opens, or on a first visit only the search |
| `js/address.js` | The address of each resort, `#` and its id. The head of `page.html` reads it first |
| `js/resorts.js` | Loads a resort when it opens, and what holds for all that don't say otherwise |
| `js/list.js` | The short list of all resorts for the search and the map, made by `tools/list.mjs`. `tools/resorts.mjs` has the full one, for the tools and tests |
| `js/ahead.js` | Loads the likely resorts while one types in the search |
| `js/sources/` | One file for each kind of source that resorts can name: `jma.js` for stations, `gelandemap.js`, `shigakogen.js`, `hakubavalley.js` and `ownpage.js` for lifts, `hasuike.js` for snow depth |
| `worker/` | A small Cloudflare Worker that reads what the page can't read itself: [worker/README.md](worker/README.md) |
| `js/api.js`, `js/net.js` | Requests and the browser cache |
| `js/about.js` | The words under "How these numbers are made" |
| `tools/altitudes.py` | Lifts, runs and buildings of a resort with their altitudes, to choose `bands` from |
| `tools/model.py` | Makes a resort's 3D model (`model.glb`) from open map, terrain and satellite data. `source.json` in the resort's folder names its lifts |
| `tools/look.mjs` | Finds the best angle for the first view of every model and draws the pictures shown while it loads |
| `tools/checklist.mjs` | What each resort still needs, from the resorts' own files |
| `js/physics.js` | Rain or snow, new snow depth, snowpack, surface |
| `js/model.js` | Raw answers to hours and days for each altitude |
| `js/search.js` | The page that finds a resort. `js/soon.js` lists the ones without data |
| `js/worldmap.js` | The map on that page. `js/world.js` is its data, made by `tools/world.mjs` from [Natural Earth](https://www.naturalearthdata.com/) (public domain) |
| `js/lang.js` | The language of the page. Its words are in `js/words.js`, shared places in `js/places.js`, and what only one resort has in `resorts/<id>/words.js` |
| `js/units.js` | The chosen units and all numbers as words |
| `js/moon.js` | Moonrise and moonset, and where the sun is |
| `js/temperature.js` | Temperature at each altitude, from the station and the corrected forecast |
| `js/scales.js` | Temperature and wind colors |
| `js/pane.js` | Keeps the address bar small on iPhones |
| `js/taps.js` | Makes taps on buttons dependable on iPhones |
| `js/wheel.js` | Lets the mouse wheel slide the forecast table |
| `js/cams.js` | The Cams tab: live cameras in YouTube’s player, and the replay of the last 6 hours |
| `js/bigmoon.js` | The large moon in the note of the sun and moon circle. `models/moon.webp` is made by `tools/moon.py` from NASA's CGI Moon Kit (public domain) |
| `js/satellite.js` | The newest Sentinel-2 picture, read from the public GeoTIFF files |
| `js/mountain.js` | The 3D mountain: labels, wind, snow line, freezing level |
| `vendor/three.js` | The parts of three.js 0.188 that `mountain.js` uses, bundled with esbuild |
| `js/gfx.js` | Small graphics |
| `js/app.js` | The page |

## Sources

Weather from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0, free for non-commercial use), readings from the [Japan Meteorological Agency](https://www.jma.go.jp/), snow depth from the [Shiga Kogen Visitor Center](https://visitor-center.shigakogen.gr.jp/), lift status from [gelandemap](https://gelandemap.com/) with yukiyama's data, the Shiga Kogen tourism association and the resorts' own pages. Maps and models from © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, Copernicus, ESA WorldCover and Natural Earth. Satellite pictures contain modified Copernicus Sentinel data, found through [Earth Search](https://element84.com/earth-search/). The moon is from NASA's CGI Moon Kit.
