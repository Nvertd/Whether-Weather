// Everything about Hakuba Norikura that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "hakuba-norikura",
  name: "Hakuba Norikura",
  also: "白馬乗鞍温泉",
  place: "Otari, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7694, 137.8705],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 870, name: "Wakaguri", lift: "Alps 5 base", at: [36.7656, 137.87691] }, // from the terrain data
    { m: 1140, name: "Wakaguri Top", lift: "Alps 5 top", at: [36.77047, 137.86643] }, // from the terrain data
    { m: 1295, name: "Sky View", lift: "Alps 10 top", at: [36.77759, 137.87493] }, // from the terrain data
    { m: 1598, name: "Summit", lift: "Alps 11 top", at: [36.77724, 137.85745] },
  ],
  main: 1140,
  fogSpot: [36.77724, 137.85745],

  view3d: { turn: 151, tilt: 18, wind: { east: -12, south: 540, altitude: 1087, size: 0.5 } },
  pictures: { dark: "resorts/hakuba-norikura/dark.webp", light: "resorts/hakuba-norikura/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hakunori.com/en/",
  // Lengths: surfsnow.jp/guide/htm/r0010gc1.htm; it has none for Alps 11, so that one is measured on the map. The ones called high-speed let go of the cable.
  lifts: {
    source: "gelandemap", area: 226, page: "https://www.hakubavalley.com/en/weather_en/detail_norikura_en/",
    list: [
      { id: 679, name: "Alps 1", type: "chair", seats: 2, grip: "fixed", length: 720 },
      { id: 690, name: "Alps 3", type: "chair", seats: 2, grip: "detachable", length: 1080 },
      { id: 691, name: "Alps 4", type: "chair", seats: 2, grip: "fixed", length: 683 },
      { id: 189, name: "Alps 5", type: "chair", seats: 2, grip: "detachable", length: 1126 },
      { id: 190, name: "Alps 6", type: "chair", seats: 2, grip: "detachable", length: 780 },
      { id: 192, name: "Alps 8", type: "chair", seats: 2, grip: "fixed", length: 524 },
      { id: 193, name: "Alps 9", type: "chair", seats: 2, grip: "fixed", length: 721 },
      { id: 194, name: "Alps 10", type: "chair", seats: 2, grip: "fixed", length: 449 },
      { id: 3076, name: "Alps 11", type: "chair", seats: 2, grip: "fixed", length: 1192, measured: true },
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
  done: { temperature: 101, pictures: 100 },
};
