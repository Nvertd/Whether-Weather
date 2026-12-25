// Everything about Hakuba Iwatake that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "hakuba-iwatake",
  name: "Hakuba Iwatake",
  also: "白馬岩岳",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7175, 137.8536],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 750, name: "Iwatake Village", lift: "gondola base", at: [36.71705, 137.85862] },
    { m: 1100, name: "Hitotoki-no-Mori", lift: "5-sen South base", at: [36.72222, 137.83767] },
    { m: 1289, name: "Mountain Harbor", lift: "gondola top", known: "Mountain Harbor (Gondola Top)", at: [36.72835, 137.84034] },
  ],
  main: 1289,
  fogSpot: [36.72835, 137.84034],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "resorts/hakuba-iwatake/model.json",
  pictures: { dark: "resorts/hakuba-iwatake/dark.webp", light: "resorts/hakuba-iwatake/light.webp" },
  view3d: {
    turn: 131, tilt: 20,
    wind: { east: 14, south: 23, altitude: 1230, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.7252, 137.8453], perDegree: [110973.48, 89331.06],
    edge: [1407, 952, 1423, 908, 1425, 860, 1406, 790, 1359, 736, 1239, 657, 1173, 588, 1076, 368, 1007, 270, 963, 133, 937, 94, 900, 65, 831, 43, 711, 45, 618, 22, 538, -30, 490, -84, 448, -170, 437, -265, 484, -501, 475, -571, 430, -627, 249, -684, 207, -708, 139, -776, 114, -817, 85, -908, 80, -1123, 34, -1176, -35, -1198, -131, -1197, -261, -1137, -379, -1123, -450, -1136, -599, -1214, -780, -1276, -995, -1257, -1039, -1236, -1155, -1115, -1252, -1045, -1336, -999, -1365, -960, -1375, -914, -1335, -750, -1310, -710, -1124, -559, -1037, -416, -803, -250, -772, -212, -741, -148, -725, -78, -725, -6, -749, 112, -787, 200, -821, 364, -820, 411, -801, 454, -699, 516, -603, 518, -538, 488, -468, 422, -407, 386, -362, 369, -266, 360, -150, 389, -26, 461, 55, 550, 89, 640, 100, 711, 99, 807, 84, 877, 57, 944, 52, 991, 110, 1148, 158, 1202, 243, 1245, 315, 1250, 453, 1211, 573, 1204, 682, 1155, 753, 1144, 848, 1155, 978, 1217, 1074, 1214, 1136, 1180, 1228, 1069, 1267, 1041, 1355, 1002],
  },

  report: "https://iwatake-mountain-resort.com/",
  cams: "https://iwatake.panomax.com/",
  // Lengths: surfsnow.jp/guide/htm/r0143gc1.htm, and skiresort.com for 3-sen North and Paradise, with how the cable holds the chairs. The gondola of 2024: steep.jp/en/mountains/101574.
  // Paradise is on the resort's list but not on the map.
  lifts: {
    source: "gelandemap", area: 228, page: "https://www.hakubavalley.com/en/weather_en/detail_iwatake_en/",
    list: [
      { id: 17, name: "Noah Gondola", type: "gondola", seats: 10, grip: "detachable", length: 2205, ride: 7 },
      { id: 405, name: "3-sen North", type: "chair", seats: 2, grip: "fixed", length: 684 },
      { id: 406, name: "4-sen East", type: "chair", seats: 2, grip: "fixed", length: 315 },
      { id: 681, name: "5-sen South", type: "chair", seats: 4, grip: "detachable", length: 725 },
      { id: 680, name: "View 2", type: "chair", seats: 2, grip: "fixed", length: 752 },
      { id: 685, name: "Sawa Lift", type: "chair", seats: 2, grip: "fixed", length: 843 },
      { id: 687, name: "Kamo 1", type: "chair", seats: 2, grip: "fixed", length: 903 },
      { id: 688, name: "Rai Pair", type: "chair", seats: 2, grip: "fixed", length: 397 },
      { id: 689, name: "Chuo Express", type: "chair", seats: 2, grip: "detachable", length: 1652 },
      { id: 686, name: "Paradise Triple", type: "chair", seats: 3, grip: "fixed", length: 677, parts: [] },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  // How far off the temperature forecast was at that station in past winters, by tools/temperature.py. The entries are explained in resorts/happo-one/resort.js.
  history: {
    cells: { jma_msm: 959, gfs_global: 1441 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [2.0, -0.1, 1.0, 0.5, 0.8, 1.0], [2.3, 0.8, 1.3, 0.6, 0.8, 0.9], [2.6, 0.8, 1.3, 0.5, 0.9, 0.7], [1.7, 0.3, 1.4, 0.7, 1.2, 1.0],
      [0.7, 0.0, 0.9, 0.6, 1.0, 1.0], [0.7, -0.3, 0.9, 0.5, 0.8, 0.6], [0.9, -0.2, 0.6, 0.8, 0.7, 0.9], [1.5, -0.1, 0.8, 0.8, 0.8, 0.8],
    ],
    later: [0.8, 1.3, 2.0, 2.4, 0.9, 0.1, -0.4, 0.3],
    keeps: [[0, 1], [1, 0.89], [2, 0.79], [3, 0.7], [6, 0.48], [9, 0.36], [12, 0.28], [18, 0.25], [24, 0.27], [36, 0.11]],
  },
  done: { temperature: 101, view: 100, pictures: 100 },
};
