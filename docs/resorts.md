# The resorts in the search

`resorts/` holds the resorts that can be opened, listed in `tools/resorts.mjs`. `js/soon.js` holds those that are only listed, as "Not available yet". A resort with an `area` stands under that area once two resorts share it. Other names of an area are in `AREAS` in `js/resorts.js`.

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

## Altitudes

Read on 25 December 2026. An altitude that is marked in a resort's file isn't published: it comes from `tools/altitudes.py`.

| What | Source |
|---|---|
| Base and top of the Hakuba Valley resorts | [Hakuba Valley](https://hakubavalley.com/en/ski_resort_info_en) |
| Gondola stations of Goryu and Tsugaike | [tabi-mag: Goryu](https://tabi-mag.jp/nn405/), [Tsugaike](https://tabi-mag.jp/nn709/) |
| Base and top of the 13 areas in the middle of Shiga Kogen, rise of their lifts | [Shiga Kogen Resort](https://shigakogen.co.jp/snow-slope/), one page for each area |
| Okushiga Kogen, Yakebitaiyama, Kumanoyu | Weathernews: [34821](https://weathernews.jp/ski/spot/34821/), [34803](https://weathernews.jp/ski/spot/34803/), [34822](https://weathernews.jp/ski/spot/34822/) |
| Madarao Kogen, Tangram, Nozawa Onsen, Sapporo Teine (read on 26 December 2026) | Weathernews: [34805](https://weathernews.jp/ski/spot/34805/), [35508](https://weathernews.jp/ski/spot/35508/), [34801](https://weathernews.jp/ski/spot/34801/), [31401](https://weathernews.jp/ski/spot/31401/) |
| Yokoteyama and Shibutoge, 1,705 to 2,307 m | [Orion Tour](https://www.orion-tour.co.jp/ski/navi/articles/gelande/7282) |

Stations: the nearest one that measures rain, snow, wind and temperature. That is Hakuba (701 m), Omachi (783 m) for Kashimayari and Jiigatake, Kusatsu (1,224 m) for Shiga Kogen, Shinano (685 m) for Madarao Kogen and Tangram, Nozawa Onsen (576 m), and Sapporo (17 m, in the city) for Sapporo Teine. Two gauges nearer to the slopes give the past rain, but not the snow: Mt. Teine (14157, 576 m) for Sapporo Teine, and Tarumoto (54892, 637 m, 4.6 km from both) for Madarao Kogen and Tangram.

How the gauges compare with the stations, in hourly readings of the agency from November 2023 to 25 December 2026, November to April only:

| Gauge and station | Rain (over 4° at the gauge) | Below 0° | Rainy days agree (correlation) |
|---|---|---|---|
| Tarumoto to Shinano | 990 to 690 mm, 1.44 times | 1,680 to 746 mm, 2.25 times | 0.89 |
| Mt. Teine to Sapporo | 518 to 362 mm, 1.43 times | 1,646 to 1,466 mm, 1.12 times | 0.97 |

The temperature is the station's, moved to the gauge's altitude by 0.65° per 100 m. On Mt. Teine the lead over the station shrinks in the cold, which fits snow that blows past the gauge. In Tarumoto it grows, so Shinano records less than half of Tarumoto's water in the cold. There the depth that grew at Shinano counts first, and its water only when the depth did not grow.
 Kusatsu lies 8 to 18 km away on the other side of the ridge, where it often snows less. Kasadake (1,477 m, 7 km) is nearer to Shiga Kogen but only measures rain. The [visitor center at Hasuike](https://visitor-center.shigakogen.gr.jp/topics/topics-5543.html/) (1,480 m) reads snow depth, temperature and weather every morning at 9:00. Its depth and new snow show on the pages of Shiga Kogen (`snow` in the resort’s file, js/sources/hasuike.js), and rain, wind and temperature by the hour stay with Kusatsu. The center says that its place gets less snow than other parts of Shiga Kogen.

## Linked resorts

One can ski between them, so they share a mountain ("Linked resorts" in new-resort.md). Read on 25 December 2026.

| Linked | Source |
|---|---|
| Hakuba Goryu, Hakuba47 | Their runs meet at Alps-daira on the map |
| Hakuba Cortina, Hakuba Norikura | [watabi](https://watabi.org/articles/hakuba-cortina-ski-guide): connected on the mountain, one ticket |
| Shiga Kogen: the 13 areas in the middle; Yakebitaiyama and Okushiga Kogen; Yokoteyama, Shibutoge and Kumanoyu | [Shiga Kogen](https://www.shigakogen.gr.jp/english/topics/five-ski-areas-in-shiga-kogen.html). The middle and Yakebitaiyama are linked too, but all together would be too large for one model. A bus runs between them and Kumanoyu |
| Madarao Kogen, Tangram | [Madarao](https://www.madarao.jp/12635): shared pass |
| Takasu Snow Park, Dynaland | [watabi](https://watabi.org/articles/takasu-snow-park-ski-guide): lifts meet at the top, one ticket |
| Akakura Kanko, Akakura Onsen | [steep.jp](https://steep.jp/en/ski-area/akakura-kanko/) |
| GALA Yuzawa, Ishiuchi Maruyama | [watabi](https://watabi.org/articles/ishiuchi-maruyama-ski-guide): runs connect, with the pass for three resorts |

Niseko and the pair Kagura and Naeba are linked as well, but far larger, so their parts stay apart.
