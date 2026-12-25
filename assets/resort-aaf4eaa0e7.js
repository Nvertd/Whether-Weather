// Everything about Tsugaike that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-78d608b2e7.js";

export default {
  words,
  id: "tsugaike",
  name: "Tsugaike",
  also: "栂池高原 Tsugaike Kogen Mountain Resort",
  place: "Otari, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7596, 137.8463],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 839, name: "Tsugaike Kogen", lift: "gondola base", at: [36.74962, 137.87084] },
    { m: 950, name: "Yuki-no-Hiroba", lift: "gondola middle station", folded: true, at: [36.7541, 137.86] }, // from the terrain data
    { m: 1290, name: "Shirakaba", lift: "Shirakaba quad top", at: [36.75853, 137.84863] }, // from the terrain data
    { m: 1582, name: "Tsuga-no-Mori", lift: "gondola top", known: "Tsuga-no-Mori (Gondola Top)", at: [36.76547, 137.83079] },
    { m: 1704, name: "Upper Tsuga-no-Mori", lift: "Tsuga 2 top", at: [36.76515, 137.83873] },
  ],
  main: 1582,
  fogSpot: [36.76515, 137.83873],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "assets/model-b0f617229e.json",
  pictures: { dark: "assets/dark-8c5543cf20.webp", light: "assets/light-548c540774.webp" },
  view3d: {
    turn: 103, tilt: 10,
    wind: { east: 293, south: 18, altitude: 1280, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.7557, 137.8506], perDegree: [110974.05, 89295.72],
    edge: [1765, 1221, 1798, 1187, 1810, 1141, 1820, 877, 1844, 809, 1928, 692, 1935, 645, 1923, 599, 1846, 477, 1711, 341, 1594, 188, 1530, 60, 1406, -52, 1368, -113, 1334, -203, 913, -662, 806, -717, 634, -847, 448, -896, 401, -894, 378, -887, 308, -823, 274, -659, 209, -558, 173, -526, 88, -484, -31, -471, -124, -493, -343, -592, -445, -693, -529, -837, -590, -874, -705, -907, -766, -946, -833, -1014, -869, -1076, -947, -1167, -984, -1229, -1101, -1309, -1147, -1323, -1291, -1337, -1626, -1324, -1673, -1313, -1757, -1268, -1848, -1240, -1886, -1210, -1925, -1122, -1933, -1027, -1897, -938, -1815, -820, -1766, -710, -1635, -482, -1612, -389, -1610, -293, -1591, -249, -1533, -207, -1437, -200, -1346, -172, -1206, -79, -982, 102, -894, 245, -743, 400, -685, 443, -438, 534, -295, 527, -199, 535, 144, 643, 239, 656, 479, 656, 526, 664, 653, 730, 817, 905, 935, 987, 1439, 1211, 1556, 1240, 1700, 1246, 1746, 1235],
  },

  report: "https://www.tsugaike.gr.jp/snow/slopes/",
  cams: "https://www.tsugaike.gr.jp/snow/livecamera/",
  // Lengths: surfsnow.jp/guide/htm/r0144gc1.htm, for the gondola 4,120 m in all, divided at Shirakaba station as on the map. How the cable holds the chairs: skiresort.com.
  // Left out: the ropeway to the nature park, and lifts in the feed that the resort no longer lists (Skyliner 1 and 4, Romance 11, Han-no-ki 2).
  lifts: {
    source: "gelandemap", area: 227, page: "https://www.hakubavalley.com/en/weather_en/detail_tsugaike_en/",
    list: [
      { id: 1213, name: "Eve Gondola, lower part", type: "gondola", seats: 6, grip: "detachable", length: 1070, measured: true, parts: ["Eve Gondola"] },
      { id: 148, name: "Eve Gondola, upper part", type: "gondola", seats: 6, grip: "detachable", length: 3050, measured: true, parts: ["Eve Gondola"] },
      { id: 318, name: "Tsuga 2", type: "chair", seats: 2, grip: "fixed", length: 627 },
      { id: 319, name: "Tsuga 1", type: "chair", seats: 2, grip: "fixed", length: 520, parts: [] },
      { id: 275, name: "Han-no-ki Express", type: "chair", seats: 2, grip: "detachable", length: 790 },
      { id: 317, name: "T3", type: "chair", seats: 4, grip: "detachable", length: 1602 },
      { id: 316, name: "Han-no-ki 1", type: "chair", seats: 4, grip: "detachable", length: 1150 },
      { id: 315, name: "Shirakaba Quad", type: "chair", seats: 4, grip: "detachable", length: 1201 },
      { id: 333, name: "Maruyama 1", type: "chair", seats: 4, grip: "detachable", length: 727 },
      { id: 323, name: "Champion Quad", type: "chair", seats: 4, grip: "detachable", length: 954 },
      { id: 322, name: "Tsugaike 1", type: "chair", seats: 2, grip: "fixed", length: 436, parts: [] },
      { id: 314, name: "Karamatsu Express", type: "chair", seats: 2, grip: "detachable", length: 1200 },
      { id: 321, name: "Central Triple", type: "chair", seats: 3, grip: "detachable", length: 1147 },
      { id: 330, name: "Skyliner 2", type: "chair", seats: 4, grip: "detachable", length: 876 },
      { id: 331, name: "Skyliner 3", type: "chair", seats: 4, grip: "detachable", length: 909 },
      { id: 334, name: "Romance Lift", type: "chair", seats: 2, grip: "fixed", length: 128, parts: [] },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  // How far off the temperature forecast was at that station in past winters, by tools/temperature.py. The entries are explained in resorts/happo-one/resort.js.
  history: {
    cells: { jma_msm: 1045, gfs_global: 1441 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [2.7, 0.5, 1.3, 0.8, 0.8, 0.8], [3.0, 1.3, 1.7, 0.7, 0.9, 0.7], [3.2, 1.3, 1.9, 0.4, 0.9, 0.6], [1.9, 0.2, 1.3, 0.5, 1.0, 1.0],
      [0.3, -0.5, 0.6, -0.1, 0.7, 0.6], [0.1, -0.6, 0.4, 0.5, 0.4, 0.3], [0.9, -0.1, 0.4, 0.8, 0.5, 0.6], [1.9, 0.2, 1.0, 1.1, 0.6, 0.7],
    ],
    later: [0.8, 1.3, 2.0, 2.4, 0.9, 0.1, -0.4, 0.3],
    keeps: [[0, 1], [1, 0.9], [2, 0.8], [3, 0.72], [6, 0.51], [9, 0.37], [12, 0.29], [18, 0.25], [24, 0.27], [36, 0.1]],
  },
  done: { temperature: 101, view: 100, pictures: 100 },
};
