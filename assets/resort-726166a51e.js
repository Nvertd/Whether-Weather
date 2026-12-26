// Everything about Jiigatake that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-9fd21bd456.js";

export default {
  words,
  id: "jiigatake",
  name: "Jiigatake",
  also: "爺ガ岳",
  place: "Omachi, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.5605, 137.7968],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 940, name: "Jiigatake Base", lift: "Pair 1 base", at: [36.55894, 137.80272] },
    { m: 1030, name: "Echo", lift: "Pair 1 top", at: [36.56167, 137.79796] }, // from the terrain data
    { m: 1185, name: "Raicho", lift: "Pair 3 top", at: [36.56282, 137.79052] }, // from the terrain data
  ],
  main: 1185,
  fogSpot: [36.56282, 137.79052],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "assets/model-ad380b0419.json",
  pictures: { dark: "assets/dark-2fa1121fb6.webp", light: "assets/light-e77e8e040b.webp" },
  view3d: {
    turn: 123, tilt: 10,
    wind: { east: 145, south: -39, altitude: 1180, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.5604, 137.7967], perDegree: [110970.39, 89521.55],
    edge: [651, 321, 711, 217, 731, 149, 727, 54, 691, -34, 677, -54, 616, -91, 394, -182, 192, -349, -69, -382, -270, -455, -485, -449, -631, -369, -665, -335, -685, -291, -688, -243, -658, -180, -483, -58, -256, 15, -35, 109, 26, 146, 117, 223, 249, 278, 441, 375, 487, 389, 559, 391, 602, 373],
  },

  report: "https://jiigatake.com/gelande/",
  // Lengths: surfsnow.jp/guide/htm/r0857gc1.htm; the escalator is measured on the map. Left out: a small tow for children, without any published facts.
  lifts: {
    source: "gelandemap", area: 234, page: "https://www.hakubavalley.com/en/weather_en/detail_jiigatake_en/",
    list: [
      { id: 670, name: "Pair 1", type: "chair", seats: 2, grip: "fixed", length: 541 },
      { id: 671, name: "Pair 2", type: "chair", seats: 2, grip: "fixed", length: 851 },
      { id: 672, name: "Pair 3", type: "chair", seats: 2, grip: "fixed", length: 669 },
      { id: 673, name: "Pair 4", type: "chair", seats: 2, grip: "fixed", length: 544 },
      { id: 4237, name: "Snow escalator", type: "carpet", seats: 1, grip: "fixed", length: 37, measured: true, parts: [] },
    ],
  },
  station: { source: "jma", id: "48191", archive: "a0399", name: "Omachi", word: "city", m: 783 },
  // How far off the temperature forecast was at that station in past winters, by tools/temperature.py. The entries are explained in resorts/happo-one/resort.js.
  history: {
    cells: { jma_msm: 1105, gfs_global: 1354 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [1.1, -0.2, 0.3, 0.5, 0.2, 0.5], [1.4, -0.1, 0.3, 0.5, 0.3, 0.3], [1.1, -0.5, 0.4, -0.2, 0.2, 0.2], [0.9, -0.7, 0.8, 0.2, 0.6, 0.5],
      [0.3, -0.9, 0.8, -0.1, 0.5, 0.5], [0.1, -0.6, 0.5, -0.3, 0.4, 0.2], [0.2, -0.6, 0.0, 0.3, 0.1, 0.3], [0.7, -0.4, 0.1, 0.2, 0.2, 0.4],
    ],
    later: [0.5, 0.8, 1.4, 2.2, 0.9, -0.2, -0.7, 0.0],
    keeps: [[0, 1], [1, 0.87], [2, 0.76], [3, 0.66], [6, 0.4], [9, 0.24], [12, 0.16], [18, 0.17], [24, 0.22], [36, 0.03]],
  },
  done: { temperature: 105, view: 100, pictures: 100 },
};
