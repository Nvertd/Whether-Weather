// One entry per resort. Add a resort here and the rest of the app follows.
// Bands run from the lowest to the highest. `at` is the middle of the slopes: the weather
// models have a grid of about 5 km, so one point serves the whole mountain and the
// elevation of each band does the rest. A band's own `at` only places its label on the 3D model,
// and `known` is the name most people use, shown on its band while that is selected.
// A `folded` band is rarely open. In Now it stays closed behind the band below it.
export const RESORTS = [
  {
    id: "happo-one",
    name: "Happo One",
    also: "Hakuba Happo-one 八方尾根", // other names that the search finds
    place: "Hakuba, Nagano, Japan",
    area: "Hakuba Valley", // resorts with the same area stand together in the search
    at: [36.7022, 137.8333],
    timezone: "Asia/Tokyo",
    seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
    seasonEnd: "06-30",
    main: 1400, // the lift station at the top of the main run: the page opens on it
    model: "assets/happo-one-a0a8c9aad8.json", // 3D mountain, packed: x east, z south, y altitude times the scale in its extras
    // The first 3D view and the wind arrow, set by hand on tune.html: `arrange` in js/mountain.js tells what they mean.
    view3d: {
      turn: 82.2, tilt: 11.5, wide: { zoom: 0.98, x: 0.025, y: 0 }, phone: { zoom: 1, x: 0.03, y: 0 },
      wind: { east: 328, south: -69, altitude: 1480, size: 0.62 },
      colors: { dark: { trees: "#062312", forest: "#32493c", runs: "#ffffff" }, light: { trees: "#0f2f1c", forest: "#396a4e", runs: "#eef5ff" } },
    },
    bands: [
      { m: 760, name: "Happo", lift: "gondola base", at: [36.70183, 137.83702] },
      { m: 1210, name: "Kitaone Kogen", lift: "Kitaone quad", at: [36.71002, 137.81955] },
      { m: 1400, name: "Usagidaira", lift: "gondola top", known: "Usagidaira Terrace (Gondola Top)", at: [36.6975, 137.81584] },
      { m: 1680, name: "Kurobishidaira", lift: "Alpen quad top", at: [36.6983, 137.8064] },
      { m: 1831, name: "Happo-ike Sanso", lift: "Grat quad top", folded: true, at: [36.69697, 137.79927] },
    ],
    lifts: true, // js/lifts.js reads the live status of this resort
    fogSpot: [36.69916, 137.80547], // where the chance of fog is worked out: the top of the Kurobishi 3 lift
    report: "https://www.happo-one.jp/en/", // the resort's own snow report
    cams: "https://www.happo-one.jp/en/gelande/livecamera/",
    // The resort's live streams on YouTube, lowest first like `bands`, as embedded on its camera page. A stream that the resort starts anew gets a new id.
    streams: [
      { id: "BHo4tHKIDow", name: "Car Park 3", m: 737 },
      { id: "hMY3VnL4Pyk", name: "Gondola", m: 770 },
      { id: "8xqRaPJX_N4", name: "Panorama", m: 1198 },
      { id: "9ej1bDX8Kd8", name: "Usagidaira", m: 1391 },
      { id: "21HCv58C99o", name: "Alpen Quad", m: 1678 },
    ],
    // The satellite picture: its map square, and the frame around the resort. Origin, scale, first view (east and south) and
    // edge are those of the 3D model; tools/edge.mjs prints the edge.
    space: {
      square: "54STF", origin: [36.7025, 137.817], perDegree: [110973.05, 89357.34], view: [0.991, -0.136],
      edge: [1924, 654, 1992, 633, 2039, 579, 2073, 515, 2113, 402, 2116, 331, 2081, 270, 1923, 124, 1807, -87, 1676, -258, 1649, -350, 1643, -470, 1588, -576, 1567, -694, 1534, -756, 1417, -841, 1310, -970, 1229, -1021, 1182, -1031, 1062, -1026, 968, -1046, 824, -1042, 754, -1056, 668, -1099, 632, -1131, 533, -1294, 516, -1309, 471, -1326, 400, -1336, 335, -1309, 247, -1195, 157, -1116, 55, -983, 11, -898, -63, -803, -144, -752, -280, -706, -418, -611, -448, -573, -547, -381, -617, -202, -682, -102, -732, -50, -833, 15, -893, 89, -965, 152, -1140, 230, -1234, 339, -1293, 381, -1406, 419, -1526, 427, -1657, 484, -1701, 539, -1720, 609, -1708, 678, -1657, 728, -1612, 741, -1540, 737, -1450, 703, -1380, 691, -1164, 673, -996, 682, -901, 674, -640, 720, -528, 762, -412, 792, -220, 779, -80, 806, 155, 761, 395, 768, 533, 806, 772, 783, 939, 807, 1080, 783, 1441, 786, 1511, 772, 1642, 712, 1831, 680],
    },
    // A Japan Meteorological Agency station: temperature, wind, precipitation and snow depth.
    station: { id: "48141", name: "Hakuba village", m: 701 },
    // How far off the temperature forecast was at that station in 14,350 hours of past winters, by tools/temperature.py. docs/temperature.md explains every number.
    history: {
      cells: { jma_msm: 1294, gfs_global: 1441 }, // altitude of the grid cell in each model
      months: [11, 12, 1, 2, 3, 4], // the months that were measured
      endsAt: 1224, // from this altitude up the forecast has no such error: seen at Kusatsu, a station on a slope
      reaches: 0.1, // how much of what the station's reading adds counts from `endsAt` up, from Kusatsu's readings. 1 would be all of it
      cloud: [20, 80], wind: 3, // %, and m/s: where the columns of `first` part
      // °C too warm (or too cold, with a minus), for 0 to 2 h, 3 to 5 h, and so on. While the Japanese model lasts (about 3 days):
      // clear and calm, clear and windy, partly cloudy and calm, partly cloudy and windy, overcast and calm, overcast and windy.
      first: [
        [3.1, 3.4, 1.8, 1.1, 1.3, 0.8], [3.7, 3.5, 2.4, 1.4, 1.6, 1.0], [4.2, 3.3, 2.5, 1.0, 1.6, 1.0], [2.5, 0.0, 1.7, 0.2, 1.5, 0.7],
        [0.7, -1.0, 0.7, -0.5, 0.8, 0.3], [0.2, -1.1, 0.6, -0.1, 0.6, 0.1], [1.1, -0.1, 0.6, 0.4, 0.9, 0.6], [2.3, 1.7, 1.3, 1.1, 1.1, 0.7],
      ],
      later: [0.8, 1.3, 2.0, 2.4, 0.9, 0.1, -0.4, 0.3], // after that, from the American model, by the hour alone
      // Hours since the last reading, and how much then is left of what the numbers above don't explain.
      keeps: [[0, 1], [1, 0.9], [2, 0.8], [3, 0.72], [6, 0.49], [9, 0.35], [12, 0.27], [18, 0.24], [24, 0.27], [36, 0.08]],
    },
  },
];

/** Other names of an area that the search finds. An area needs no entry here. */
export const AREAS = { "Hakuba Valley": "白馬バレー" };

// Resorts without data yet. The search page lists them as not available.
export const SOON = [
  { name: "Hakuba Goryu", place: "Hakuba, Nagano, Japan", area: "Hakuba Valley", also: "白馬五竜", at: [36.6631, 137.8333] },
  { name: "Hakuba Iwatake", place: "Hakuba, Nagano, Japan", area: "Hakuba Valley", also: "白馬岩岳", at: [36.7175, 137.8536] },
  { name: "Nozawa Onsen", place: "Nozawaonsen, Nagano, Japan", also: "野沢温泉", at: [36.9083, 138.4819] },
  { name: "Madarao", place: "Iiyama, Nagano, Japan", also: "Madarao Kogen Mountain 斑尾高原", at: [36.8525, 138.2897] },
  { name: "Sapporo Teine", place: "Sapporo, Hokkaido, Japan", also: "札幌 サッポロテイネ", at: [43.0961, 141.2098] },
];
