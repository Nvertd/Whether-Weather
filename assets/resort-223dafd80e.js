// Everything about Hakuba Goryu that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-e8641920d1.js";

export default {
  words,
  id: "hakuba-goryu",
  name: "Hakuba Goryu",
  also: "白馬五竜",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6631, 137.8333],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 820, name: "Toomi", lift: "gondola base", at: [36.66367, 137.83498] }, // the published top less the published rise
    { m: 1120, name: "Iimori", lift: "Cosmo Four top", at: [36.66704, 137.82648] }, // from the terrain data
    { m: 1515, name: "Alps-daira", lift: "gondola top", known: "Alps-daira (Gondola Top)", at: [36.66351, 137.81452] },
    { m: 1640, name: "Upper Alps-daira", lift: "Alps 4 top", at: [36.65917, 137.81107] }, // from the terrain data
  ],
  main: 1515,
  fogSpot: [36.65917, 137.81107],

  view3d: { turn: 79, tilt: 10, wind: { east: 90, south: 908, altitude: 1184, size: 0.5 } },
  pictures: { dark: "assets/dark-d3b35e9fe8.webp", light: "assets/light-97ecfab2f8.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hakubagoryu.jp/en/?season=winter",
  cams: "https://www.hakubagoryu.jp/en/live-camera/",
  // Lengths: surfsnow.jp/guide/htm/r0041gc1.htm. How the cable holds the chairs: skiresort.com. The feed has one entry for Alps 2 and 4 and says in its remark which one runs (`idle`: the remark with which this one doesn't), several for the Toomi Sky Four by time of day,
  // and none for the lifts of Iimori: `helper` reads those from `page`, where they are `written` like this.
  lifts: {
    source: "gelandemap", area: 230, helper: "goryu", page: "https://www.hakubavalley.com/en/weather_en/detail_goryu_en/",
    list: [
      { id: 553, name: "Goryu Telecabine", type: "gondola", seats: 8, grip: "detachable", length: 2013 },
      { id: 554, name: "Toomi Sky Four", type: "chair", seats: 4, grip: "detachable", length: 913, entries: [554, 840, 839] },
      { id: 555, name: "Toomi 1", type: "chair", seats: 2, grip: "fixed", length: 358 },
      { id: 556, name: "Toomi 2", type: "chair", seats: 2, grip: "fixed", length: 745, entries: [556, 841] },
      { id: 557, name: "Alps 1", type: "chair", seats: 2, grip: "fixed", length: 616 },
      { id: "alps-2", name: "Alps 2", type: "chair", seats: 2, grip: "fixed", length: 574, entries: [558], idle: "アルプス第4営業" },
      { id: "alps-4", name: "Alps 4", type: "chair", seats: 2, grip: "fixed", length: 740, entries: [558], idle: "アルプス第2営業" },
      { id: 559, name: "Alps 3", type: "chair", seats: 2, grip: "fixed", length: 672 },
      { id: "iimori-1", name: "Iimori 1", type: "chair", seats: 2, grip: "detachable", length: 537, written: "いいもり第1高速ペアリフト", without: { comment: "Its status is only on the resort’s own page" } },
      { id: "iimori-6", name: "Iimori 6", type: "chair", seats: 2, grip: "fixed", length: 648, written: "いいもり第6ペアリフト", without: { comment: "Its status is only on the resort’s own page" } },
      { id: "milky", name: "Milky Four", type: "chair", seats: 4, grip: "fixed", length: 521, written: "ミルキーフォーリフト", without: { comment: "Its status is only on the resort’s own page" } },
      { id: "cosmo", name: "Cosmo Four", type: "chair", seats: 4, grip: "detachable", length: 934, written: "LAND ROVER コスモフォーリフト", without: { comment: "Its status is only on the resort’s own page" } },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  // How far off the temperature forecast was at that station in past winters, by tools/temperature.py. The entries are explained in resorts/happo-one/resort.js.
  history: {
    cells: { jma_msm: 1277, gfs_global: 1354 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [3.1, 2.3, 1.8, 0.9, 1.5, 0.9], [3.7, 2.3, 2.3, 1.1, 1.7, 0.8], [4.1, 1.7, 2.4, 1.0, 1.8, 0.9], [2.5, 0.1, 1.8, 0.4, 1.7, 1.0],
      [0.8, -0.5, 0.9, 0.2, 1.1, 0.7], [0.5, -0.4, 0.9, 0.2, 0.8, 0.4], [1.1, 0.1, 0.8, 0.3, 1.0, 0.8], [2.4, 0.8, 1.4, 0.6, 1.2, 0.8],
    ],
    later: [1.4, 1.8, 2.5, 3.0, 1.6, 0.8, 0.1, 0.8],
    keeps: [[0, 1], [1, 0.9], [2, 0.8], [3, 0.71], [6, 0.49], [9, 0.35], [12, 0.26], [18, 0.23], [24, 0.24], [36, 0.06]],
  },
  done: { temperature: 101, pictures: 100 },
};
