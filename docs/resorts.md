# The resorts in the search

`resorts/` holds the resorts that can be opened, listed in `js/resorts.js`. `js/soon.js` holds those that are only listed, as "Not available yet". A resort with an `area` stands under that area once two resorts share it. Other names of an area are in `AREAS` in `js/resorts.js`.

Collected on 25 December 2026.

## Sources

| What | Source |
|---|---|
| Names, places, kilometers of runs, lifts | [OpenSkiMap](https://openskimap.org/) (`ski_areas.geojson`), made from OpenStreetMap, ODbL |
| Places of the four parts of Niseko United | Their gondolas in OpenStreetMap |
| Whether it runs in winter 2026/27, courses and lifts | [SURF&SNOW's list of closing dates](https://surfsnow.jp/close/), 375 resorts |
| Town | Reverse geocoder of the Geospatial Information Authority of Japan |
| Closed or paused | [List of closures 2026/27](https://skibumpslabo.com/archives/7963) and [2025/26](https://skibumpslabo.com/archives/7325) |
| Shiga Kogen, Myoko, Lake Shirakaba | [Shiga Kogen](https://www.shigakogen.gr.jp/ski-info-jpn.html), [Myoko city](https://www.city.myoko.niigata.jp/docs/106.html), [8Peaks Resort](https://nagano-ticket.com/resorts/8peaks) |

## What counts

- **Hakuba Valley, Shiga Kogen, Lake Shirakaba, Myoko:** every resort that runs this winter. Lake Shirakaba includes those within about 8 km of the lake.
- **Elsewhere, "major":** at least 10 km of mapped runs, or at least 10 courses and 5 lifts.
- **Smaller, but widely known, so added by hand:** Asahidake, Hakkoda, Gassan, Mt.T, Manza Onsen, Daisen White Resort.
- **Left out because they are closed or paused:** Echo Valley, Grandee Hatoriko, Hakuba Highland, Hakuba Minekata.
- **Unsure:** Yamaboku Wild Snow Park is large enough, but not in the list of this winter, so it is left out. Mizuho Highland isn't in that list either, but its own site announces the season, so it is in.
