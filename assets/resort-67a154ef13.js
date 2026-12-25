// Everything about Tsugaike that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "tsugaike",
  name: "Tsugaike",
  also: "栂池高原 Tsugaike Kogen Mountain Resort",
  place: "Otari, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7596, 137.8463],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 839, name: "Tsugaike Kogen", lift: "gondola base", at: [36.74962, 137.87084] },
    { m: 950, name: "Yuki-no-Hiroba", lift: "gondola middle station", folded: true, at: [36.7541, 137.86] }, // from the terrain data
    { m: 1290, name: "Shirakaba", lift: "Shirakaba quad top", at: [36.75853, 137.84863] }, // from the terrain data
    { m: 1582, name: "Tsuga-no-Mori", lift: "gondola top", known: "Tsuga-no-Mori (Gondola Top)", at: [36.76547, 137.83079] },
    { m: 1704, name: "Upper Tsuga-no-Mori", lift: "Tsuga 2 top", at: [36.76515, 137.83873] },
  ],
  main: 1582,
  fogSpot: [36.76515, 137.83873],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "assets/model-b0f617229e.json",
  pictures: { dark: "assets/dark-ae4f1e8e0f.webp", light: "assets/light-7bc416daef.webp" },
  view3d: {
    turn: 121, tilt: 14,
    wind: { east: 293, south: 18, altitude: 1280, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.7557, 137.8506], perDegree: [110974.05, 89295.72],
    edge: [1765, 1221, 1798, 1187, 1810, 1141, 1820, 877, 1844, 809, 1928, 692, 1935, 645, 1923, 599, 1846, 477, 1711, 341, 1594, 188, 1530, 60, 1406, -52, 1368, -113, 1334, -203, 913, -662, 806, -717, 634, -847, 448, -896, 401, -894, 378, -887, 308, -823, 274, -659, 209, -558, 173, -526, 88, -484, -31, -471, -124, -493, -343, -592, -445, -693, -529, -837, -590, -874, -705, -907, -766, -946, -833, -1014, -869, -1076, -947, -1167, -984, -1229, -1101, -1309, -1147, -1323, -1291, -1337, -1626, -1324, -1673, -1313, -1757, -1268, -1848, -1240, -1886, -1210, -1925, -1122, -1933, -1027, -1897, -938, -1815, -820, -1766, -710, -1635, -482, -1612, -389, -1610, -293, -1591, -249, -1533, -207, -1437, -200, -1346, -172, -1206, -79, -982, 102, -894, 245, -743, 400, -685, 443, -438, 534, -295, 527, -199, 535, 144, 643, 239, 656, 479, 656, 526, 664, 653, 730, 817, 905, 935, 987, 1439, 1211, 1556, 1240, 1700, 1246, 1746, 1235],
  },

  report: "https://www.tsugaike.gr.jp/snow/slopes/",
  cams: "https://www.tsugaike.gr.jp/snow/livecamera/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { view: 93, pictures: 93 },
};
