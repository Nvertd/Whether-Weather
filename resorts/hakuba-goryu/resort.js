// Everything about Hakuba Goryu that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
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

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "resorts/hakuba-goryu/model.json",
  pictures: { dark: "resorts/hakuba-goryu/dark.webp", light: "resorts/hakuba-goryu/light.webp" },
  view3d: {
    turn: 76, tilt: 14,
    wind: { east: 77, south: 51, altitude: 1280, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.6643, 137.825], perDegree: [110972.34, 89401.54],
    edge: [-665, -654, -683, -610, -690, -514, -703, -468, -766, -366, -841, -307, -999, -254, -1052, -206, -1090, -145, -1123, -54, -1181, 51, -1218, 165, -1334, 318, -1362, 410, -1420, 542, -1418, 614, -1361, 718, -1324, 748, -1258, 774, -1162, 777, -1140, 769, -1075, 738, -941, 636, -855, 595, -645, 541, -557, 503, -395, 460, -299, 467, -187, 509, -139, 511, 62, 433, 206, 347, 368, 301, 536, 300, 962, 371, 1031, 359, 1069, 329, 1121, 223, 1077, 37, 1094, -82, 1140, -166, 1284, -327, 1341, -433, 1344, -456, 1334, -526, 1301, -559, 1186, -590, 1119, -618, 985, -718, 825, -773, 682, -770, 472, -719, 345, -651, 208, -607, 44, -507, -49, -482, -97, -481, -191, -502, -273, -552, -345, -616, -416, -711, -455, -737, -502, -745, -549, -733, -615, -705],
  },

  report: "https://www.hakubaescal.com/winter-en/",
  cams: "https://www.hakubaescal.com/winter-en/live/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { view: 93, pictures: 93 },
};
