// Everything about Hakuba47 that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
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

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "assets/model-b1c3bc548a.json",
  pictures: { dark: "assets/dark-5f3b3e2915.webp", light: "assets/light-aa8a8164be.webp" },
  view3d: {
    turn: 32, tilt: 14,
    wind: { east: 88, south: -305, altitude: 1330, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.6731, 137.8196], perDegree: [110972.5, 89391.36],
    edge: [-947, 1447, -921, 1486, -869, 1535, -780, 1571, -708, 1573, -623, 1531, -531, 1420, -423, 1324, -368, 1218, -353, 1148, -339, 981, -304, 891, -285, 797, -240, 712, -195, 656, -138, 613, -71, 586, 23, 568, 124, 504, 146, 462, 163, 343, 205, 257, 504, -55, 610, -215, 690, -305, 707, -350, 726, -492, 771, -576, 821, -629, 918, -699, 1014, -806, 1139, -919, 1284, -1079, 1298, -1124, 1295, -1172, 1240, -1251, 1197, -1271, 1078, -1274, 1007, -1289, 943, -1320, 846, -1392, 776, -1399, 731, -1382, 630, -1318, 487, -1189, 404, -1141, 294, -1095, 262, -1059, 214, -949, 150, -877, -189, -572, -271, -523, -383, -482, -519, -347, -610, -178, -639, 85, -631, 156, -578, 263, -523, 422, -527, 517, -563, 632, -572, 728, -671, 972, -716, 1056, -778, 1130, -871, 1205, -952, 1353, -957, 1425],
  },

  report: "https://www.hakuba47.co.jp/winter/en/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { view: 93, pictures: 93 },
};
