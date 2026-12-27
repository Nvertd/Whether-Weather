// Everything about Hakuba47 that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-dd33506947.js";

export default {
  words,
  id: "hakuba47",
  name: "Hakuba47",
  also: "白馬47",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6726, 137.8219],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 820, name: "47 Base", lift: "gondola base", at: [36.68456, 137.82773] },
    { m: 1180, name: "Minos", lift: "gondola top", at: [36.67649, 137.81666] }, // from the terrain data
    { m: 1450, name: "Upper slopes", lift: "Line C top", at: [36.66975, 137.81927] }, // from the terrain data
    { m: 1614, name: "Summit", lift: "Line E top", at: [36.66154, 137.81118] },
  ],
  main: 1614,
  fogSpot: [36.66154, 137.81118],

  view3d: { turn: 20, tilt: 10, wind: { east: -382, south: -425, altitude: 1322, size: 0.5 } },
  pictures: { dark: "assets/dark-74ec91af92.webp", light: "assets/light-e54c250609.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hakuba47.co.jp/winter/en/",
  // Lengths: surfsnow.jp/guide/htm/r0061gc1.htm. How the cable holds the chairs: skiresort.com.
  lifts: {
    source: "gelandemap", area: 252, page: "https://www.hakubavalley.com/en/weather_en/detail_hakuba47_en/",
    list: [
      { id: 3, name: "47 Line 8 Gondola", type: "gondola", seats: 8, grip: "detachable", length: 1456 },
      { id: 4, name: "47 Line A/B", type: "chair", seats: 2, grip: "fixed", length: 595 },
      { id: 5, name: "47 Line C", type: "chair", seats: 4, grip: "detachable", length: 1228 },
      { id: 6, name: "47 Line D", type: "chair", seats: 2, grip: "fixed", length: 993 },
      { id: 7, name: "47 Line E", type: "chair", seats: 2, grip: "detachable", length: 1036 },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  // How far off the temperature forecast was at that station in past winters, by tools/temperature.py. The entries are explained in resorts/happo-one/resort.js.
  history: {
    cells: { jma_msm: 1277, gfs_global: 1441 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [3.1, 2.3, 1.8, 0.9, 1.5, 0.9], [3.7, 2.3, 2.3, 1.1, 1.7, 0.8], [4.1, 1.7, 2.4, 1.0, 1.8, 0.9], [2.5, 0.1, 1.8, 0.4, 1.7, 1.0],
      [0.8, -0.5, 0.9, 0.2, 1.1, 0.7], [0.5, -0.4, 0.9, 0.2, 0.8, 0.4], [1.1, 0.1, 0.8, 0.3, 1.0, 0.8], [2.4, 0.8, 1.4, 0.6, 1.2, 0.8],
    ],
    later: [0.8, 1.3, 2.0, 2.4, 0.9, 0.1, -0.4, 0.3],
    keeps: [[0, 1], [1, 0.9], [2, 0.8], [3, 0.71], [6, 0.49], [9, 0.35], [12, 0.26], [18, 0.23], [24, 0.24], [36, 0.06]],
  },
  done: { temperature: 101, pictures: 100 },
};
