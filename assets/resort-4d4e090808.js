// Everything about Tangram that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-c2b9e7c6b5.js";

export default {
  words,
  id: "tangram",
  name: "Tangram",
  also: "タングラム斑尾 Tangram Ski Circus Madarao",
  place: "Shinano, Nagano, Japan",
  area: "Madarao",
  at: [36.8495, 138.2640],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 800, name: "Tangram Base", lift: "Quad 3 base", at: [36.85327, 138.2641] },
    { m: 940, name: "Heartland Course", lift: "Quad 3 top", at: [36.84887, 138.26669] }, // from the terrain data
    { m: 1115, name: "Lake Nojiri Terrace", lift: "Quad 5 top", at: [36.84485, 138.26519] }, // from the terrain data
    { m: 1320, name: "Upper Tangram", lift: "Pair 2 top", at: [36.84382, 138.27066] },
  ],
  main: 1115,
  fogSpot: [36.84382, 138.27066],

  pictures: { dark: "assets/dark-23bfba9a23.webp", light: "assets/light-e702295c3e.webp" }, // of the shared mountain, with the areas of the others gray
  view3d: { turn: 357, tilt: 34, wind: { east: -643, south: -159, altitude: 1023, size: 0.5 } },
  report: "https://www.tangram.jp/ski/ski/",
  // Lengths: tangram.jp/ski/ski/lift.php. Seats and how the cable holds the chairs: skiresort.com.
  lifts: {
    source: "ownpage", id: "tangram", page: "https://www.tangram.jp/ski/ski/lift.php",
    list: [
      { id: "第1ペア", name: "Pair 1", type: "chair", seats: 2, grip: "fixed", length: 885 },
      { id: "第2ペア", name: "Pair 2", type: "chair", seats: 2, grip: "fixed", length: 476 },
      { id: "第3クワッド", name: "Quad 3", type: "chair", seats: 4, grip: "fixed", length: 572 },
      { id: "第5クワッド", name: "Quad 5", type: "chair", seats: 4, grip: "fixed", length: 974 },
      { id: "第6ペア", name: "Pair 6", type: "chair", seats: 2, grip: "fixed", length: 585 },
    ],
  },
  station: { source: "jma", id: "48061", archive: "a0394", name: "Shinano", word: "town", m: 685 }, // the nearest with rain, snow, wind and temperature
  gauge: { source: "jma", id: "54892", name: "Tarumoto", m: 637 }, // 4.6 km to the north. It only measures precipitation, and only its rain counts
  // From Shinano's readings of November 2023 to December 2026: docs/temperature.md
  history: {
    cells: { jma_msm: 719, gfs_global: 699 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [2.2, 1.1, 1.0, 0.2, 0.3, 0.2], [2.6, 2.0, 1.2, 0.7, 0.4, 0.1], [2.5, 1.9, 1.3, 0.9, 0.4, 0.2], [1.4, 1.3, 0.9, 0.9, 0.5, 0.2],
      [0.8, 0.7, 0.9, 0.5, 0.4, 0.2], [0.1, 0.3, 0.4, 0.2, 0.3, 0.1], [0.6, 0.4, 0.2, 0.1, 0.1, 0.1], [1.5, 0.4, 0.7, 0.3, 0.3, 0.3],
    ],
    later: [-0.1, 0.1, 0.6, 0.6, 0.1, -0.5, -0.9, -0.4],
    keeps: [[0, 1], [1, 0.83], [2, 0.7], [3, 0.61], [6, 0.41], [9, 0.29], [12, 0.22], [18, 0.17], [24, 0.15], [36, 0.05]],
  },
  done: { pictures: 106, temperature: 106 },
};
