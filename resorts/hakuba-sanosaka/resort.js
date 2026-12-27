// Everything about Hakuba Sanosaka that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "hakuba-sanosaka",
  name: "Hakuba Sanosaka",
  also: "白馬さのさか White Resort",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6233, 137.8359],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 800, name: "Sanosaka Base", lift: "Quad 2 base", at: [36.6282, 137.84181] }, // from the terrain data
    { m: 1000, name: "Paradise", lift: "Quad 2 top", at: [36.62061, 137.83705] }, // from the terrain data
    { m: 1090, name: "Lake Down", lift: "Quad 3 top", at: [36.6191, 137.83194] }, // from the terrain data
    { m: 1150, name: "New Paradise", lift: "Pair 5 top", at: [36.61982, 137.82999] }, // from the terrain data
  ],
  main: 1090,
  fogSpot: [36.61982, 137.82999],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "resorts/hakuba-sanosaka/model.json",
  pictures: { dark: "resorts/hakuba-sanosaka/dark.webp", light: "resorts/hakuba-sanosaka/light.webp" },
  view3d: {
    turn: 65, tilt: 20,
    wind: { east: 69, south: 95, altitude: 1120, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.6239, 137.8359], perDegree: [110971.58, 89448.24],
    edge: [24, -498, -24, -445, -62, -358, -71, -238, -49, -146, -43, -50, -59, 19, -91, 84, -173, 170, -255, 220, -346, 250, -535, 254, -576, 281, -651, 430, -652, 478, -640, 524, -607, 559, -509, 627, -441, 695, -399, 717, -238, 765, -50, 799, 68, 779, 164, 777, 325, 734, 391, 704, 452, 631, 525, 480, 612, 367, 624, 322, 609, 253, 520, 173, 480, 113, 444, -25, 447, -73, 477, -164, 564, -334, 632, -432, 647, -550, 625, -618, 540, -703, 496, -718, 448, -718, 259, -616, 126, -561],
  },

  report: "https://sanosaka.jp/",
  // Lengths and how the cable holds the chairs: skiresort.com, except Pair 5, which is measured on the map (418 m; 370 m there).
  lifts: {
    source: "gelandemap", area: 231, page: "https://www.hakubavalley.com/en/weather_en/detail_sanosaka_en/",
    list: [
      { id: 675, name: "Quad 2", type: "chair", seats: 4, grip: "detachable", length: 980 },
      { id: 676, name: "Quad 3", type: "chair", seats: 4, grip: "detachable", length: 875 },
      { id: 677, name: "Pair 5", type: "chair", seats: 2, grip: "fixed", length: 418, measured: true },
      { id: 678, name: "Pair 6", type: "chair", seats: 2, grip: "fixed", length: 516 },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  // How far off the temperature forecast was at that station in past winters, by tools/temperature.py. The entries are explained in resorts/happo-one/resort.js.
  history: {
    cells: { jma_msm: 1246, gfs_global: 1354 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [2.8, 0.8, 1.5, 0.9, 1.4, 1.0], [3.4, 0.7, 1.7, 0.5, 1.6, 0.9], [3.7, 0.8, 1.8, 0.9, 1.6, 0.9], [2.4, 0.6, 1.9, 1.2, 1.9, 1.5],
      [1.1, 0.1, 1.4, 1.1, 1.3, 1.4], [0.9, 0.1, 1.2, 0.7, 1.1, 0.9], [1.1, 0.0, 0.8, 0.7, 1.0, 1.0], [2.2, 0.3, 1.0, 1.0, 1.3, 0.9],
    ],
    later: [1.4, 1.7, 2.5, 3.1, 1.7, 0.8, 0.1, 0.8],
    keeps: [[0, 1], [1, 0.9], [2, 0.8], [3, 0.71], [6, 0.48], [9, 0.33], [12, 0.24], [18, 0.2], [24, 0.22], [36, 0.05]],
  },
  done: { temperature: 101, view: 100, pictures: 100 },
};
