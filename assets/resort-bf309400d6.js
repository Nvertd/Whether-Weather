// Everything about Nozawa Onsen that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-6043069a8d.js";

export default {
  words,
  id: "nozawa-onsen",
  name: "Nozawa Onsen",
  also: "野沢温泉",
  place: "Nozawaonsen, Nagano, Japan",
  area: "",
  at: [36.9170, 138.4690],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 627, name: "Nagasaka", lift: "Nagasaka Gondola base", at: [36.9201, 138.45255] },
    { m: 1075, name: "Obin-daira", lift: "Paradise Four base", folded: true, at: [36.92544, 138.46793] },
    { m: 1230, name: "Uenotaira", lift: "Hikage Gondola top", at: [36.92142, 138.47677] },
    { m: 1417, name: "Yamabiko Station", lift: "Nagasaka Gondola top", at: [36.90662, 138.48177] },
    { m: 1650, name: "Mt. Kenashi", lift: "Yamabiko Four top", at: [36.89799, 138.48616] },
  ],
  main: 1417,
  fogSpot: [36.89799, 138.48616],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "assets/model-448744dd7b.json",
  view3d: {
    turn: 302, tilt: 14,
    wind: { east: -219, south: -108, altitude: 1160, size: 0.5 },
  },
  pictures: { dark: "assets/dark-ba33c98ebe.webp", light: "assets/light-e13a15e0cc.webp" },
  space: {
    square: "54STF", origin: [36.9167, 138.4688], perDegree: [110977.07, 89108.76],
    edge: [-2371, 243, -2349, 310, -2265, 396, -1971, 604, -1729, 800, -1643, 841, -1564, 896, -1454, 945, -1321, 1047, -1199, 1124, -1016, 1182, -921, 1196, -831, 1228, -746, 1272, -609, 1369, -428, 1428, -327, 1493, -223, 1592, -160, 1627, -70, 1659, 24, 1661, 107, 1613, 132, 1572, 146, 1502, 183, 1414, 229, 1358, 307, 1303, 375, 1280, 539, 1248, 611, 1255, 679, 1277, 758, 1332, 836, 1423, 941, 1481, 998, 1524, 1092, 1633, 1168, 1755, 1258, 1834, 1316, 1939, 1343, 2128, 1425, 2216, 1466, 2240, 1536, 2250, 1680, 2238, 1879, 2158, 2075, 1947, 2223, 1872, 2365, 1678, 2410, 1594, 2413, 1450, 2395, 1356, 2413, 1213, 2410, 1141, 2367, 1030, 2299, 963, 2254, 947, 2135, 942, 2090, 956, 2011, 1011, 1945, 1039, 1802, 1057, 1713, 1092, 1618, 1105, 1547, 1097, 1480, 1069, 1421, 1028, 1362, 953, 1325, 839, 1317, 600, 1274, 388, 1285, 245, 1314, 104, 1313, -40, 1287, -205, 1264, -247, 1177, -330, 1108, -427, 1086, -496, 1060, -637, 1000, -740, 965, -773, 902, -808, 741, -851, 554, -958, 402, -1030, 241, -1078, 41, -1160, -30, -1224, -71, -1283, -139, -1351, -197, -1427, -244, -1510, -273, -1602, -288, -1620, -352, -1650, -495, -1667, -633, -1708, -696, -1742, -777, -1829, -853, -2006, -892, -2066, -983, -2145, -1073, -2177, -1144, -2183, -1167, -2176, -1223, -2132, -1246, -2091, -1258, -1972, -1315, -1764, -1348, -1550, -1360, -1239, -1409, -1130, -1546, -997, -1593, -887, -1554, -701, -1558, -653, -1587, -562, -1644, -485, -1701, -441, -1767, -412, -1883, -384, -1924, -359, -2190, -117, -2313, 60, -2349, 149],
  },
  report: "https://en.nozawaski.com/the-mountain/moutain-info/slopes-lifts/",
  cams: "https://nozawaski.com/winter/course/livecam_map/",
  // Lengths: the resort's own trail map. How the cable holds the chairs: skiresort.com; it doesn't have the Paradise Four. Left out: Utopia and Karasawa, which the resort's list of this winter doesn't have.
  lifts: {
    source: "ownpage", id: "nozawa-onsen", page: "https://nozawaski.com/winter/lift_price/lift_time/",
    list: [
      { id: "長坂ゴンドラ", name: "Nagasaka Gondola", type: "gondola", seats: 10, grip: "detachable", length: 3129 },
      { id: "日影ゴンドラ", name: "Hikage Gondola", type: "gondola", seats: 15, grip: "detachable", length: 2274 },
      { id: "やまびこフォー", name: "Yamabiko Four", type: "chair", seats: 4, grip: "detachable", length: 1097 },
      { id: "やまびこ第2フォー", name: "Yamabiko Four 2", type: "chair", seats: 4, grip: "detachable", length: 732 },
      { id: "スカイライン連絡ペア", name: "Skyline Link", type: "chair", seats: 2, grip: "fixed", length: 198 },
      { id: "上ノ平フォー", name: "Uenotaira Four", type: "chair", seats: 4, grip: "detachable", length: 1752 },
      { id: "パラダイスフォー", name: "Paradise Four", type: "chair", seats: 4, grip: "fixed", length: 934 },
      { id: "チャレンジペア", name: "Challenge Pair", type: "chair", seats: 2, grip: "fixed", length: 1223 },
      { id: "カンダハーペア", name: "Kandahar Pair", type: "chair", seats: 2, grip: "fixed", length: 872 },
      { id: "日影フォーリフト", name: "Hikage Four", type: "chair", seats: 4, grip: "fixed", length: 523 },
      { id: "遊ロード", name: "Yu Road", type: "carpet", seats: 1, grip: "fixed", length: 288, parts: [] },
      { id: "日影トリプル", name: "Hikage Triple", type: "chair", seats: 3, grip: "fixed", length: 201 },
      { id: "長坂トリプル", name: "Nagasaka Triple", type: "chair", seats: 3, grip: "fixed", length: 271 },
      { id: "長坂フォー", name: "Nagasaka Four", type: "chair", seats: 4, grip: "fixed", length: 664 },
      { id: "長坂ゴンドラ連絡ペア", name: "Nagasaka Gondola Link", type: "chair", seats: 2, grip: "fixed", length: 431 },
    ],
  },
  station: { source: "jma", id: "48031", archive: "a0393", name: "Nozawa Onsen village", word: "village", m: 576 },
  // From the village's readings of November 2023 to December 2026: docs/temperature.md
  history: {
    cells: { jma_msm: 1007, gfs_global: 692 }, months: [11, 12, 1, 2, 3, 4], endsAt: 1224, reaches: 0.1, cloud: [20, 80], wind: 3,
    first: [
      [0.7, 2.3, 0.8, 2.1, 0.3, 1.1], [1.1, 3.0, 0.8, 2.4, 0.3, 0.9], [2.6, 3.4, 1.7, 2.3, 0.6, 0.8], [5.1, 4.2, 3.1, 3.0, 1.1, 1.1],
      [3.4, 2.5, 2.3, 1.8, 1.0, 0.8], [1.6, 1.9, 1.1, 1.5, 0.4, 0.5], [-0.2, 1.3, 0.3, 1.2, 0.2, 0.4], [0.2, 1.8, 0.4, 1.5, 0.4, 1.0],
    ],
    later: [-0.2, -0.1, 0.8, 2.5, 1.3, 0.3, -0.6, -0.4],
    keeps: [[0, 1], [1, 0.82], [2, 0.7], [3, 0.61], [6, 0.38], [9, 0.24], [12, 0.18], [18, 0.13], [24, 0.14], [36, 0]],
  },
  done: { view: 106, pictures: 106, temperature: 106 },
};
