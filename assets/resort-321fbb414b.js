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
  station: { source: "jma", id: "48191", name: "Omachi", word: "city", m: 783 },
  done: { view: 100, pictures: 100 },
};
