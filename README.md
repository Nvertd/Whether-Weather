# Whether Weather

Snow, rain or a mix, hour by hour and at every altitude of the mountain.

A static web page with no server and no keys. It covers 32 resorts: Hakuba Valley, Shiga Kogen, Madarao Kogen, Tangram, Nozawa Onsen and Sapporo Teine. Happo One is complete, the others so far have the forecast, their altitudes, a weather station, the 3D view and the satellite picture. Linked resorts share one mountain. Every resort uses the same code: [docs/new-resort.md](docs/new-resort.md) tells how to add one, and [docs/resort-checklist.md](docs/resort-checklist.md) shows what each one still needs.

## Run it

```
npm start   # http://localhost:8080
npm test    # needs Node 20 or newer
```

`page.html` is the page to work on: open `http://localhost:8080/page.html`. `index.html` is the one that people open, made by

```
node tools/release.mjs 30   # the version number
```

It copies every file to `assets/` under a name that changes with its content. Browsers keep files for a while (GitHub Pages asks for 10 minutes), and a page that mixes an old script with a new one breaks, as the 3D view did in version 24. Run it before each push. To publish, serve this folder from any static host.

The release also writes `sw.js` from `tools/sw.js`, a service worker that keeps the page's own files on the device, so a later visit downloads only what changed. The page itself is always asked for fresh; the saved one stands in without a connection, or after 4 seconds on a weak one. Weather and lift answers are never saved by it. Safari may throw the files away after about a week without a visit. To turn this off, run `node tools/release.mjs 31 off` and push: browsers then remove the worker and its files on the next visit. Keep `sw.js` at its address, because browsers look for updates there.

## Where things are

| File | What it does |
|---|---|
| `resorts/<id>/resort.js` | Everything that only holds for one resort: altitudes, 3D view, lifts, cameras, station and corrections |
| `resorts/<id>/` | Beside it, the resort's 3D model (`model.json`, packed by `tools/pack.mjs` from `model.glb`, read by `js/pack.js`) and two pictures of it without weather (`dark.webp`, `light.webp`), shown until the 3D view is ready |
| `js/start.js` | Starts the resort that opens, or on a first visit only the search |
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

## Data

- [Open-Meteo](https://open-meteo.com/) forecast API: 14 days ahead and 7 back, for each altitude. Free for non-commercial use, up to 10,000 calls a day per visitor's address. One request here counts as several calls because it asks for five altitudes and many values.
- Open-Meteo historical forecast API: hourly weather since 1 November, kept in the browser for the day.
- Open-Meteo wind: speed and gusts 10 m above the ground, one value for the grid cell.
- Japan Meteorological Agency, stations 48141 (Hakuba, 701 m), 48191 (Omachi, 783 m), 42121 (Kusatsu, 1,224 m), 48061 (Shinano, 685 m), 48031 (Nozawa Onsen, 576 m) and 14163 (Sapporo, 17 m), and the gauges 14157 (Mt. Teine, 576 m) and 54892 (Tarumoto, 637 m), only for rain: recorded temperature, wind, precipitation and snow depth, every hour. These files serve JMA's own website and may change without notice. The forecast works without them.
- [Shiga Kogen Visitor Center](https://visitor-center.shigakogen.gr.jp/topics/topics-5543.html/): snow depth and new snow at Hasuike (1,480 m), read every morning at 9:00. Its own page of records loads the same address. No terms for reuse found.

All times are the device's, and a tap on one shows the resort's with its zone (`js/zones.js`). Only the daily snow and rain totals follow the resort's clock, from 18:00 to 18:00.

Before now, precipitation and wind speed show only what the station recorded, and temperature is worked out for the chosen altitude from its reading and the forecast ([docs/temperature.md](docs/temperature.md)). A missing reading stays empty and is never filled from the model. What the station never measures (feels like, fog, visibility, gusts, snow line, clouds at night) shows the past forecast for the chosen altitude, and the info note beside the title says which is which. The station measures the amount of water, so rain, slush or snow is worked out from its temperature and humidity. There is no public hourly station on the mountain itself, and the resort's snow report can't be read by a page in the browser.

## The 3D model

x is east, z is south, and y is altitude in metres times `asset.extras.vertical_scale`. To change it, replace `model.glb` in the resort's folder and run `node tools/pack.mjs resorts/happo-one/model.glb`. The nodes `terrain`, `base` and `runs` carry the snow line and the freezing level. Labels point at the `at` coordinates of each altitude in the resort's file. Without WebGL the same labels show as a list.

The mountains, lakes, rivers and coast on the map of resorts lie in `relief/`, made by `tools/relief.py` from Copernicus DEM GLO-90, OpenStreetMap (through Overture Maps) and Natural Earth. The page loads them only when someone zooms in on Japan. Their credits stand in the map's info note and must stay there.

The credits in the model's `asset.copyright` (Copernicus, OpenStreetMap, ESA WorldCover) must stay visible. The short form stays visible in the corner of the 3D view, and the full text is behind the info icon next to it.

## How the numbers are made

- **Fog:** `fogAt()` in `js/model.js`. Cloud cover and humidity on pressure levels from JMA MSM and NOAA GFS, read between the levels around an altitude, averaged over the models and turned into a chance, for 72 hours.
  - Fitted and tested with hourly readings from 14 to 24 December 2026 at Mt. Fuji, Tashiro, Washikura, Sugadaira, Kusatsu, Nasu Highlands and Sukayu (1,680 station hours). Fog means humidity of 98% or more, which stands in for being in cloud. Each day was scored with weights fitted on the other days.
  - Skill over always giving the average (Brier skill score): 0.24 for the combination, 0.16 for MSM cloud alone, 0.15 for GFS cloud alone. At 50% and up it caught 43% of the foggy hours, and 40% of those alerts were wrong. Adding DWD ICON changed little.
  - At three valley and lake stations that measure visibility (Oku-Nikko, Karuizawa, Lake Kawaguchi) it was no better than the average at giving the chance of less than 1 km.
  - The test used the first hours of each model run, not forecasts made days ahead, and no station on Happo One.
- **Visibility:** one value for the grid cell, so it is the same at every altitude and can disagree with the fog chance. It is only in the hourly table.
- **Snow line and 0° line:** drawn in the ground's shader in `js/mountain.js`. The cut sides and slopes that face away from the first viewpoint have none. Their labels are painted into the 3D picture right after the ground, so everything else covers them; the see-through buttons over them carry the notes.
- **Sun:** `js/moon.js` gives its direction (within 0.02° of PyEphem, December 2026 to May 2027). The 3D view draws it and its way over the sky on a dome that is not to scale.
- **When 3D can't start:** `startModel()` in `js/app.js` tries again with less (no smooth edges). If that fails too, the altitudes become a list with the reason above it.
- **Web page:** GitHub Pages can serve this folder as it is. It is the same as the file for download.
- **Lift status:** `js/lifts.js` reads one of the sources in `js/sources/`: `gelandemap.js` for Hakuba Valley (the public feed of gelandemap.com, with yukiyama's data) and `shigakogen.js` for Shiga Kogen (the tourism association's own data, which any page may read). `ownpage.js` gets Madarao Kogen, Tangram, Nozawa Onsen and Sapporo Teine from the resorts' own pages through our helper (`worker/`). It asks at most once a minute and only while the Now tab is in view. Without an answer every lift reads "Status unknown"; a synced status counts for at most 15 minutes after the source stops answering. Lengths are published ones unless marked `measured`; ride times are published for Shiga Kogen and two gondolas, and otherwise estimates. Some resorts leave lifts as running overnight, so `showing()` in `js/liftview.js` counts them as finished or not started outside their hours, unless the status was set in that time. While linked areas are in color, their lifts are listed too. `js/liftview.js` holds the words and colors, and `openLifts()` in `js/mountain.js` the opening and closing.
- **Cameras:** `streams` in the resort's file holds the ids of the resort's own YouTube streams, taken from its camera page. YouTube's terms don't allow taking frames out of a stream or storing them, so the replay moves YouTube's own player through the stream in steps of 5 minutes. The camera starts by itself, without sound, when the tab is opened, and nothing is asked from YouTube before that. YouTube doesn't play in a page opened from a file.
- **Satellite picture:** `js/satellite.js` asks [Earth Search](https://element84.com/earth-search/) for the newest Sentinel-2 pictures of the map square in `space` (the resort's file) and reads the resort's part of the red, green and blue files with range requests: about 5 MB, or 1.4 MB at 20 m when the browser asks to save data. `frameOf()` turns the picture like the 3D model's first view and leaves 12% around the model's edge (`tools/space.mjs`).
  - A job on GitHub (`.github/workflows/pictures.yml`, `tools/pictures.mjs`) does this six times a day and keeps the newest and the last clear picture as small files on the branch `pictures`. The page takes those, and reads the raw files itself only when there are none, they were made for another frame, or the job has not looked for 36 hours.
- **Time slider:** `showHour()` in `js/app.js` sets one hour, and everything on the Now tab reads that hour from the same `hours` list as the Forecast tab.
- **Temperature:** `js/temperature.js` starts from the station's reading and corrects the forecast by its errors in past winters. [docs/temperature.md](docs/temperature.md) has the rules, the numbers, the tests and the steps for another resort. `tools/temperature.py` works the numbers out.
- **Rain or snow:** the wet-bulb temperature at each altitude gives the snow share of each hour's precipitation (Wang et al. 2019, half and half at +0.8 °C). Above 85% counts as snow, below 15% as rain, and the rest as a mix.
- **New snow depth:** density depends on temperature (Hedstrom and Pomeroy 1998), so colder snow is deeper for the same water.
- **Minimum and maximum temperature of an hour:** `loadSpread()` in `js/api.js` asks Open-Meteo's ensemble service for one value, the standard deviation of the temperature over the 51 runs of the European ensemble (ECMWF, about 25 km grid, 14 days), at most every 3 hours. `likely()` in `js/model.js` lays 1.28 of it to both sides of the page's own forecast, which holds about 8 in 10 runs. The width is the same at every altitude, it is often too narrow in the first hours, and it can't show an error that all runs share. Recorded hours keep their one temperature. Without an answer the table shows one forecast temperature and says so.
- **Snowfall** shows as cm of new snow, rain as mm. The depth is the water that falls as snow divided by the density of new snow at that hour's temperature (Hedstrom and Pomeroy 1998, `newSnowDensity()`), before it settles. A recorded hour uses the measured rise of the snow, or the recorded water in the same way when it did not rise.
- **Snow on the ground:** an estimate that starts from bare ground on 1 November, adds snow, settles it, and melts 4 mm of water per degree and day. It leaves out grooming, snowmaking, wind drift and slope direction.
  On 24 December 2026 it gave 61 cm at Kurobishidaira (1,680 m), where the resort had reported 65 cm the day before. Lower down it reads less than the resort, which makes snow there: 11 cm against 50 cm at Usagidaira (1,400 m).
- **Surface:** rules over the last week's thaw, rain, new snow and wind, in `surface()`. Each comes with its reason in words, which the snow box shows under the name.
