# How the page works out temperatures

Code: `js/temperature.js`. Numbers of a resort: `history` in `resorts/<id>/resort.js`. Where the numbers come from: `tools/temperature.py`. Last worked out on 25 December 2026.

## In short

1. **Now and before:** at the station, its measured temperature. Going up, the forecast's own difference between the altitudes is added, and less of what only the valley's reading shows counts. From 1,224 m up that is a tenth.
2. **Ahead:** the forecast, minus the error that it usually had in past winters under the same conditions. What the last reading shows beyond that fades out over 36 hours.

## Where the data comes from

| What | Source |
|---|---|
| Readings now | Japan Meteorological Agency, station 48141 Hakuba, 701 m, every 10 minutes |
| Forecast for about 3 days | Japanese model MSM (`jma_msm`), about 5 km grid |
| Forecast after that, up to 14 days | American model GFS (`gfs_global`), about 13 km grid |
| Difference between altitudes | Air temperature and height at 950, 925, 900, 850, 800 and 700 hPa from GFS |
| Past readings | The agency's [download page](https://www.data.jma.go.jp/risk/obsdl/index.php), hourly, only values that passed its quality check, in `tools/readings/` |
| Past forecasts | [Open-Meteo's open archive](https://github.com/open-meteo/open-data), the newest run for each hour |

The other rows of the page (rain, wind and so on) still come from Open-Meteo's own mix of models.

## The rules

`S` is the station's altitude (701 m) and `m` the chosen altitude.

**1. Forecast at an altitude**, `F(m)`

    F(m) = T(cell) + air(m) − air(cell)

`T(cell)` is the model's temperature 2 m above the ground, at the altitude that its grid cell has in the model (`cells`: 1,294 m in MSM, 1,441 m in GFS). `air(x)` is the temperature of the free air at the height `x`, on a straight line between the two nearest pressure levels. This is the forecast's real difference for that hour, so it can also be warmer higher up. Open-Meteo itself always takes 0.65 °C per 100 m. That is only used when the levels are missing.

**2. The usual error**, `E`

- First 3 days: `first[part of the day][sky and wind]`, 48 numbers. Parts of the day are 3 hours each. Sky is clear under 20% cloud, partly cloudy, or overcast from 80%. Wind parts at 3 m/s (11 km/h), 10 m above the ground. Cloud and wind are the model's own.
- After that: `later[part of the day]`, 8 numbers. The error on nights stays about the same for 10 days ahead, but a cloud forecast that old no longer tells which nights are worst.
- From November to April only. Other months were not measured and get no correction.

Each number is the average of forecast minus reading over all hours with that condition. A condition with few hours is pulled toward the overall average, as if it had 24 more average hours.

**3. The corrected forecast**, `C(m)`

    C(m) = F(m) − E × (endsAt − m) / (endsAt − S)      from the station up to endsAt, unchanged above

The error is cold air that lies in the valley at night and that the models don't see. It ends at `endsAt` = 1,224 m, because at Kusatsu, a station at that altitude on a slope, the forecast was not too warm (0.6° too cold on average). The straight line between the two is an assumption: there is no station in between.

**4. With the station**

    rest = reading − C(S)
    T(m) = C(m) + rest × keeps(hours since the reading) × reach(m)

`reach` is 1 at the station and goes in a straight line to `reaches` at `endsAt` and above. `reaches` is 0.1.

At the hour of a reading `keeps` is 1, so at the station `T` is the reading itself. After that `keeps` is the share of the rest that was still there in past winters: 0.90 after 1 hour, 0.72 after 3, 0.49 after 6, 0.27 after 12 and 24, 0.08 after 36, then nothing.

**5. Two details**

- Near the base the humidity goes over to the station's in the same way.
- An hour has no more snow in its precipitation than at the altitude above, because cold air near the ground doesn't turn rain back into snow.

## Example

25 December, 3:00, clear and calm. The station reads −8.0°. The forecast says −3.0° at 701 m and −4.5° at 1,400 m.

- `E` = 3.7, so `C(701)` = −6.7° and `C(1,400)` = −4.5°.
- `rest` = −8.0 + 6.7 = −1.3°. Now at 1,400 m: −4.5 − 1.3 × 0.1 = **−4.6°**.
- Six hours later the rest counts for half: −0.6° at the station and −0.1° at 1,400 m, on top of that hour's corrected forecast.

## How well it works

Readings from 1 November to 30 April in the winters 2023/24, 2024/25 and 2025/26, and from 1 November to 24 December 2026: about 14,350 hours. Each winter was tested with numbers from the other winters only.

**At the station**

| | Average miss | Too warm by |
|---|---|---|
| Japanese model, as forecast | 2.07° | 1.35° |
| Corrected | 1.75° | 0.0° |
| Corrected, 1 hour after a reading | 0.72° | |
| Corrected, 3 hours after | 1.18° | |
| Corrected, 6 hours after | 1.52° | |
| Corrected, 12 hours after | 1.69° | |
| American model, as forecast | 2.10° | 0.93° |
| Corrected by the hour | 1.90° | 0.0° |

By winter, the Japanese model's average miss went from 2.31 to 1.82° (2023/24), 2.02 to 1.55° (2024/25), 1.92 to 1.92° (2025/26, no gain) and 2.09 to 1.65° (2026 so far).

**Higher up.** There are no past readings on Happo One itself. The nearest test is Kusatsu, 1,224 m on a slope 65 km away, from the readings in Hakuba:

| | Average miss at Kusatsu | Bias |
|---|---|---|
| Reading + the forecast's plain difference | 2.34° | 1.9° too cold |
| Reading + the corrected difference (version 71) | 1.78° | 0.6° too cold |
| Forecast alone | 1.05° | 0.6° too cold |

So on that slope, the forecast alone was closer than anything that starts from the valley. Only about a tenth of what the valley's reading adds (`rest`) showed up there. So `reaches` is 0.1. The project owner chose this on 25 December 2026, after version 71 had used 1. With 0.1, the average miss at Kusatsu is 1.02°.

One check on Happo One itself: on 25 December 2026 at 15:36 the resort reported 1° at 1,400 m and 0° at 1,680 m. The rule gives 1.6° and 0.5°, the forecast alone 1.9° and 0.0°, and `reaches: 1` gave −3.2° and −4.1°.

**Steps between altitudes.** At 11 stations between 354 and 3,775 m, the difference from the pressure levels was as good as or better than 0.65° per 100 m at ten, for the Japanese model.

**Days ahead.** Checked with 364 days of old GFS runs from [NOAA's archive](https://registry.opendata.aws/noaa-gfs-bdp-pds/): at 3:00 the forecast was too warm compared with 15:00 by 1.6° in the newest run, 1.3° two days ahead, 1.2° five days ahead and 1.1° ten days ahead.

**The other resorts with Hakuba's station** (version 101). Same readings and winters, but each resort has its own grid cells. Average miss at the station, as forecast and corrected:

| | Japanese model | American model |
|---|---|---|
| Hakuba Cortina | 1.96 to 1.73° | 1.92 to 1.72° |
| Hakuba Goryu | 2.08 to 1.71° | 2.29 to 1.88° |
| Hakuba47 | 2.08 to 1.71° | 2.10 to 1.90° |
| Hakuba Iwatake | 1.69 to 1.50° | 2.10 to 1.90° |
| Hakuba Norikura, Tsugaike | 1.83 to 1.65° | 2.10 to 1.90° |
| Hakuba Sanosaka | 2.09 to 1.73° | 2.39 to 1.96° |

It helps in every winter but 2025/26 with the Japanese model, where the cells of Iwatake, Norikura and Tsugaike came out 0.06° worse. The share of the rest that shows at Kusatsu is 0.12 to 0.14, so `reaches` stays 0.1.

**The resorts with Omachi's station** (version 105): 14,376 hours, November to April, from November 2023 to 26 December 2026, each winter with the numbers from the others.

| | Japanese model | American model | One hour after a reading |
|---|---|---|---|
| Kashimayari | 1.60 to 1.45° | 1.88 to 1.71° | 0.69° |
| Jiigatake | 1.45 to 1.40° | 1.88 to 1.71° | 0.67° |

The forecast is closer to begin with there than in Hakuba, so the correction is smaller. No winter came out worse. The share of the rest that shows at Kusatsu is 0.17 and 0.15, so `reaches` stays 0.1.

**Madarao Kogen, Tangram and Nozawa Onsen** (version 106): the same test with the readings of Shinano (685 m, for the first two, which share their grid cells) and Nozawa Onsen (576 m), about 14,375 hours each.

| | Japanese model | American model | One hour after a reading |
|---|---|---|---|
| Madarao Kogen, Tangram | 1.40 to 1.24° | 1.37 to 1.33° | 0.68° |
| Nozawa Onsen | 1.85 to 1.53° | 1.68 to 1.60° | 0.83° |

It helps in every winter, except that the American model at Shinano came out 0.02° worse in the few weeks of 2026/27 so far. The share of the rest that shows at Kusatsu is 0.17 and 0.15, so `reaches` stays 0.1.

**Sapporo Teine: tested, not corrected.** Sapporo's station (17 m) stands in the city, 10 km from the slopes and more than 300 m below the lowest lift. The forecast is 0.9° too cold there with the Japanese model and 1.4° with the American one, mostly in the evening and at night, which fits the warmth of a city. A correction would make the forecast better in the city (1.41 to 1.01°), but nothing shows that the slopes are off in the same way, and no station in the area measures the temperature on a slope. So the page shows the plain forecast.

**Shiga Kogen: tested, no correction needed.** The visitor center at Hasuike (1,480 m) has [read the temperature every morning at 9:00](https://visitor-center.shigakogen.gr.jp/topics/topics-5543.html/) since 2021, in whole degrees. Against 569 mornings from December 2023 to December 2026, November to April:

| | Average miss | Bias | With the average of the other winters taken off | With Kusatsu's error taken off |
|---|---|---|---|---|
| Japanese model | 2.14° | 0.5° too cold | 2.02 to 2.21° by winter, no steady gain | 2.12°, 0.6° too warm |
| American model | 2.01° | 0.2° too warm | 1.93 to 2.12° by winter, no gain | 2.04°, 0.6° too warm |

So on average the forecast is right there, and neither correction helps. The error does change with the cloud: about 1° too warm in clear weather and 0.5 to 1.8° too cold when overcast. One reading a day can't tell whether that holds at other hours, so the page doesn't use it.

Kusatsu, the station of these pages, is on the other side of the ridge. With Shiga Kogen's grid cells the forecast is 1.0 to 1.4° too cold there, which says little about the resorts. `done.temperature` without `history` marks a resort where the test found the plain forecast good enough.

## What to keep in mind

- The past forecasts are the newest run for each hour. For the Japanese model there is no archive of forecasts made 1 to 3 days before, so its numbers assume that the error stays the same over those days.
- The German model ICON, which Open-Meteo uses after the Japanese one, was 2.0 and 1.7° too warm in two winters and 1.1° too cold in the third. An average of the past doesn't correct that, so the page takes GFS there.
- A model can change. Work the numbers out again before each winter.

## For another resort

1. Find the nearest station that reports the temperature, and add it as `station` in the resort's file, with its number on the agency's download page as `archive`.
2. Find a second station on a slope or ridge, not in a hollow, 300 to 600 m higher. It shows where the valley's error ends. If the forecast has a clear error there too, `endsAt` needs another station.
3. Set `SLOPE` at the top of `tools/temperature.py` to that station, and run `python3 tools/temperature.py <id> --download`. The agency's station numbers are on its download page.
4. Compare "as forecast" with "corrected", winter by winter. Use the numbers only if they help in most winters. Otherwise leave `history` out, and the resort shows the plain forecast. Set `done.temperature` then too, so that the checklist knows it was tested.
5. Copy the last line that it prints into `history`, set `months`, and set `done.temperature` to the version of the page.

Outside Japan the page needs another model than `jma_msm`, and other readings.
