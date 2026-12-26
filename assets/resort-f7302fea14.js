// Everything about Madarao Kogen that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-e9faa7fcf4.js";

export default {
  words,
  id: "madarao-kogen",
  name: "Madarao Kogen",
  also: "斑尾高原 Madarao Mountain Resort",
  place: "Iiyama, Nagano, Japan",
  area: "Madarao",
  at: [36.8492, 138.2806],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 916, name: "Madarao Base", lift: "Super Quad base", at: [36.85041, 138.28478] },
    { m: 1055, name: "Giant Course", lift: "Quad 2 top", at: [36.84633, 138.28003] }, // from the terrain data
    { m: 1180, name: "Champion Course", lift: "Super Quad top", at: [36.84343, 138.27873] }, // from the terrain data
    { m: 1346, name: "Ocean View", lift: "Lift 13 top", at: [36.84133, 138.27531] },
  ],
  main: 1180,
  fogSpot: [36.84133, 138.27531],

  pictures: { dark: "assets/dark-80e51c50fb.webp", light: "assets/light-05aa9751ef.webp" }, // of the shared mountain, with the areas of the others gray
  view3d: { turn: 23, tilt: 34, wind: { east: 604, south: -36, altitude: 1132, size: 0.5 } },
  report: "https://www.madarao.jp/ski/conditions",
  cams: "https://www.madarao.jp/ski/live-camera",
  // Lengths and how the cable holds the chairs: skiresort.com. Lift 3 is measured on the map, because that site still has it in two parts.
  lifts: {
    source: "ownpage", id: "madarao-kogen", page: "https://www.madarao.jp/ski/conditions",
    list: [
      { id: "第1リフト", name: "Lift 1", type: "chair", seats: 2, grip: "fixed", length: 450 },
      { id: "第2クワッドリフト", name: "Quad 2", type: "chair", seats: 4, grip: "detachable", length: 610 },
      { id: "第3リフト", name: "Lift 3", type: "chair", seats: 3, grip: "fixed", length: 533, measured: true },
      { id: "第5リフト", name: "Lift 5", type: "chair", seats: 2, grip: "fixed", length: 530 },
      { id: "スーパークワッドリフト", name: "Super Quad", type: "chair", seats: 4, grip: "detachable", length: 950 },
      { id: "第11リフト", name: "Lift 11", type: "chair", seats: 2, grip: "fixed", length: 485 },
      { id: "第12リフト", name: "Lift 12", type: "chair", seats: 2, grip: "fixed", length: 440 },
      { id: "第13リフト", name: "Lift 13", type: "chair", seats: 2, grip: "fixed", length: 545 },
      { id: "第15リフト", name: "Lift 15", type: "chair", seats: 3, grip: "fixed", length: 450 },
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
