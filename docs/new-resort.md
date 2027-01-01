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
2. Add its id to `IDS` in `tools/resorts.mjs` (it is also the resort's link, `#<id>`, so it must not change later) and run `node tools/list.mjs`, which writes the short list for the search (`js/list.js`). The page loads everything else only when the resort opens. Take it out of `js/soon.js`, and keep its `area` and other names (`also`).
3. Make `resorts/<id>/words.js` with the names in Japanese and Traditional Chinese: see [Languages](#languages).
4. Run `node tools/checklist.mjs`. It lists what the resort still needs.

### Choosing the altitudes

Take three to five that people know: the main base, the tops of the main lifts, big areas, runs and buildings. `python tools/altitudes.py <latitude> <longitude>` lists them with their altitudes from map and terrain data. Use the resort's published altitude where there is one, and mark the others as in `resorts/tsugaike/resort.js`. Of five, the least important one gets `folded: true` and stays closed in Now behind the one below it, like 1,831 m at Happo One. It can't be the lowest one.

Season and time zone are those of Japan unless the resort has its own (`USUAL` in `js/resorts.js`).

## 2. The parts

Copy the shape of each entry from `resorts/happo-one/resort.js`. Its comments tell what every value means.

| Part | Entries | How to get it |
|---|---|---|
| 3D model | `model`, and `at` for each altitude | `python tools/model.py <id>` makes `model.glb` from open map, terrain and satellite data, then `node tools/pack.mjs resorts/<id>/model.glb`. It needs `source.json` in the folder: the lifts of the resort with their names on the map and on the page, and `square`, the satellite's map square. `runs` names runs of the resort that lie far from its lifts, `skip` those that aren't its own. A new square needs three clear days with snow in `DAYS`. With a picture's name after the id it only draws the runs it found, to check them first |
| First view and wind arrow | `view3d`, `done.view` | `node tools/look.mjs view <id>` finds the best angle and writes it into `resort.js`: see [The best angle](#the-best-angle). Then look at the wind arrow, by hand on `tune.html` |
| Pictures while the model loads | `pictures`, `done.pictures` | `node tools/look.mjs pictures <id>` draws `dark.webp` and `light.webp` from the first view. Again whenever the view or the model has changed |
| Lifts | `lifts` | The source has to be one in `js/sources/`. Many Japanese resorts use gelandemap: the name in the address of their lift map and the number after `skiarea=` in what it loads. Lengths and seats are published or measured. `page`: the resort's own lift page, where the source has none. `entries`: the numbers in the source when they are not `id`. `idle`: where two lifts share one entry, the remark that means only the other one runs. `parts: []`: a lift that the model doesn't have. `without`: what to show for a lift that the source leaves out. `helper` and `written`: such a lift when the resort's page on hakubavalley.com has it, see `js/sources/hakubavalley.js`. `ownpage`: where only the resort's own page has the status, our helper reads it (`worker/helper.js`), and `id` is the lift's name there |
| Cameras | `streams`, `cams` | The YouTube ids on the resort's camera page |
| Satellite picture | `space` | `node tools/space.mjs <id>` prints it from the model |
| Station | `station` | The nearest one that measures rain, snow, wind and temperature, from the [agency's map](https://www.jma.go.jp/bosai/amedas/) |
| Nearer rain | `gauge` | A gauge nearer to the slopes than the station that only measures precipitation, such as Mt. Teine: its source, number, name and altitude. It gives past rain only, because wind carries much of the snow past a gauge. Snow, slush, and hours without its reading stay the station's. What falls is told by the station's temperature and humidity, or, with `far: true` in `station` (too far below the slopes), by the past forecast at the altitude nearest to the gauge. Check first that the two agree on rainy days: [resorts.md](resorts.md) |
| Nearer snow depth | `snow` | Only where someone measures the depth nearer than the station: a file in js/sources/ and its name here, such as `hasuike` for Shiga Kogen |
| Temperature correction | `history`, `done.temperature` | [temperature.md](temperature.md). Until it is worked out, the page shows the plain forecast |
| Fog | `fogSpot` | A point high on the slopes. Without it, `at` |
| Snow report | `report` | The resort's own page |

A source of a new kind gets its own file in `js/sources/`, with the same functions as the one that is there: `readings` and `CREDIT` for a station (listed in `js/api.js`), `page`, `address`, `EVERY`, `CREDIT` and `read` for lifts (listed in `js/lifts.js`).

### Linked resorts

Resorts that one can ski between keep their own pages and altitudes but share one mountain. It has a folder like a resort, for example `resorts/goryu-47/`, whose `resort.js` lists its `members` and holds the model, the view and the satellite frame for all of them. Each member has its own pictures for loading, because the areas of the others are gray in them. Add its id to `MOUNTAIN_IDS` in `tools/resorts.mjs` and run `node tools/list.mjs`. In its `source.json`, `areas` stands instead of `lifts`: the lifts of each member under its id. `tools/model.py` then marks which part of the ground belongs to whom, for the button that gives the areas of the others their colors. The search shows linked resorts together with a link symbol. For resorts without a page, `LINKED` in `js/soon.js` does that.

A chain of linked resorts that is too large for one model is split where its parts meet. Happo One is about the right size: up to 5 km across and about 25 lifts.

### The best angle

`node tools/look.mjs view` does the same for every model, in about ten seconds. With ids it does only those. The look should feel like the resort's own trail map, so the search stays close to it.

1. The usual direction comes from the trail map. In `tools/maps.json`, note for each lift on the map where its lower and its upper end are, in dots of the picture. The difference between where a lift points on the map and where it points on the ground is the direction that the map looks in. The tool takes the average, and long lifts count more.
2. Without a map that is easy to get, the usual direction is from the base towards the peak: against the way that the lifts go up.
3. The tool tries views up to 60° to the left and right of it, and 10° to 35° above the horizon. Lower hides what lies behind, and higher looks flat like a plan.
4. The score of a view is the part of the picture that the runs in sight fill. Slopes that face away or lie behind others don't count. The farther from the usual direction, the less it counts: 30% less at 60°.
5. The best score wins, and `turn` and `tilt` go into `resort.js`.

On a shared mountain it does this once for the whole, written to the shared folder, and once for each member, written to the member's own `resort.js` together with a place for its wind arrow. Each member's direction comes from its own lifts, because a painted map bends the ground to show every slope from the front. The page shows a member closer up while the other areas are gray, with more margin where they go on (`SIDE` and `LINKED` in `js/mountain.js`), and turns to the whole when they get their colors.

A view with `byHand: true` is never overwritten: that of Happo One, 82.2° and 11.5°. New angles need new pictures: `node tools/look.mjs pictures <ids>`, then raise `done.view` and `done.pictures`.

| Direction from | Resorts |
|---|---|
| Trail map | Hakuba Goryu, Hakuba47, Hakuba Cortina, Hakuba Norikura, Hakuba Iwatake, Tsugaike, Madarao Kogen, Tangram, Nozawa Onsen, and the 13 areas in the middle of Shiga Kogen |
| Base to peak | Hakuba Sanosaka, Kashimayari, Jiigatake, Yakebitaiyama, Okushiga Kogen, Yokoteyama, Shibutoge, Kumanoyu, Sapporo Teine |

### Languages

The page speaks English, Japanese and Traditional Chinese. Its words are in three places, and each is there only once:

| Where | What |
|---|---|
| `js/words.js` | The words of the page, shared by all resorts. The English text in the code is the key: `t("Lift status")` |
| `js/places.js` | Towns, prefectures, areas, stations, the resorts that can't be opened yet, and phrases such as "gondola top" |
| `resorts/<id>/words.js` | What only this resort has: its own name, its altitudes, lifts and cameras |

Names stay English in `resort.js`, because the 3D model, the browser's memory and the tools use them. `named()` in `js/places.js` turns them into the language of the page. "Alpen quad top" needs only "Alpen quad" in `words.js`. `node tools/checklist.mjs` lists names without a translation, and `test/words.test.js` fails when a text of the page has none.

The head of `page.html` chooses the language: the one from the settings, else the first of the device's languages that the page speaks, else English. One more language is one more entry in `LANGUAGES`, `CODES` and `PLACE` in `js/lang.js` and in `SPEAKS` in `page.html`, and one more word in every list.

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
