# Adding a resort

Everything that people see is shared code. A resort is one folder with its values, and one line that lists it. The page needs only the first step to run. For everything else that is missing it says “Unavailable for now”.

## 1. The page itself

1. Make `resorts/<id>/resort.js`. `id` is lower case with hyphens and never changes, because browsers remember it.

   ```js
   export default {
     id: "bare-peak", name: "Bare Peak", place: "Town, Prefecture, Japan",
     at: [43.2, 142.4],                      // the middle of the slopes
     main: 900,                              // the altitude the page opens on: the lift station at the top of the main run
     bands: [                                // three to five, from the lowest to the highest
       { m: 500, name: "Base", lift: "gondola base" },
       { m: 700, name: "Larch Hut", lift: "Larch quad top" },
       { m: 900, name: "Middle", lift: "gondola top" },
     ],
   };
   ```
2. Import it in `js/resorts.js` and add it to `RESORTS`. Take it out of `js/soon.js`, and keep its `area` and other names (`also`).
3. Run `node tools/checklist.mjs`. It lists what the resort still needs.

### Choosing the altitudes

Take three to five that people know: the main base, the tops of the main lifts, big areas, runs and buildings. `python tools/altitudes.py <latitude> <longitude>` lists them with their altitudes from map and terrain data. Use the resort's published altitude where there is one, and mark the others as in `resorts/tsugaike/resort.js`. Of five, the least important one gets `folded: true` and stays closed in Now behind the one below it, like 1,831 m at Happo One. It can't be the lowest one.

Season and time zone are those of Japan unless the resort has its own (`USUAL` in `js/resorts.js`).

## 2. The parts

Copy the shape of each entry from `resorts/happo-one/resort.js`. Its comments tell what every value means.

| Part | Entries | How to get it |
|---|---|---|
| 3D model | `model`, and `at` for each altitude | `python tools/model.py <id>` makes `model.glb` from open map, terrain and satellite data, then `node tools/pack.mjs resorts/<id>/model.glb`. It needs `source.json` in the folder: the lifts of the resort with their names on the map and on the page. With a picture's name after the id it only draws the runs it found, to check them first |
| First view and wind arrow | `view3d`, `done.view` | `node tools/look.mjs view <id>` proposes one, looking up from the valley. Finer by hand on `tune.html` |
| Pictures while the model loads | `pictures`, `done.pictures` | `node tools/look.mjs pictures <id>` draws `dark.webp` and `light.webp` from the first view. Again whenever the view or the model has changed |
| Lifts | `lifts` | The source has to be one in `js/sources/`. Many Japanese resorts use gelandemap: the name in the address of their lift map and the number after `skiarea=` in what it loads. Lengths and seats are published or measured. `page`: the resort's own lift page, where the source has none. `entries`: the numbers in the source when they are not `id`. `parts: []`: a lift that the model doesn't have. `without`: what to show for a lift that the source leaves out |
| Cameras | `streams`, `cams` | The YouTube ids on the resort's camera page |
| Satellite picture | `space` | `node tools/space.mjs <id>` prints it from the model |
| Station | `station` | The nearest one that measures rain, snow, wind and temperature, from the [agency's map](https://www.jma.go.jp/bosai/amedas/) |
| Temperature correction | `history`, `done.temperature` | [temperature.md](temperature.md). Until it is worked out, the page shows the plain forecast |
| Fog | `fogSpot` | A point high on the slopes. Without it, `at` |
| Snow report | `report` | The resort's own page |

A source of a new kind gets its own file in `js/sources/`, with the same functions as the one that is there: `readings` and `CREDIT` for a station (listed in `js/api.js`), `page`, `address`, `EVERY`, `CREDIT` and `read` for lifts (listed in `js/lifts.js`).

### Linked resorts

Resorts that one can ski between keep their own pages and altitudes but share one mountain. It has a folder like a resort, for example `resorts/goryu-47/`, whose `resort.js` lists its `members` and holds the model, the view and the satellite frame for all of them. Each member has its own pictures for loading, because the areas of the others are gray in them. Import it in `js/resorts.js` and add it to `SHARED`. In its `source.json`, `areas` stands instead of `lifts`: the lifts of each member under its id. `tools/model.py` then marks which part of the ground belongs to whom, for the button that gives the areas of the others their colors. The search shows linked resorts together with a link symbol. For resorts without a page, `LINKED` in `js/soon.js` does that.

A chain of linked resorts that is too large for one model is split where its parts meet. Happo One is about the right size: up to 5 km across and about 25 lifts.

## 3. What is shared

Layout, texts, colors, charts, 3D view, sun and moon, the forecast and its weather models, snow and rain, snowpack, fog, ensemble range, units, search, map. Two things in there are made for Japan: the forecast models for fog and temperature (`js/api.js`) and the map's mountains and lakes (`relief/`). The fog estimate was fitted to seven stations in Japan.

## 4. When the page changes

Change the shared code once and release it: `node tools/release.mjs <version>`. Every resort gets it, because they are all the same page.

If a change needs something from each resort, say so in `PARTS` in `tools/checklist.mjs`: add a part, or raise its `asked` to the new version when existing work has to be done again. Then

```
node tools/checklist.mjs <version>   # what this version still needs, resort by resort
node tools/checklist.mjs --write     # docs/resort-checklist.md
```

The tests fail while `docs/resort-checklist.md` is out of date.
