// Everything about Sapporo Teine that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "sapporo-teine",
  name: "Sapporo Teine",
  also: "札幌 サッポロテイネ",
  place: "Sapporo, Hokkaido, Japan",
  area: "Sapporo",
  at: [43.0870, 141.2050],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 340, name: "Seikadai", lift: "Seikadai 1 base", at: [43.10347, 141.20732] },
    { m: 430, name: "Olympia", lift: "Eight Gondola base", at: [43.09509, 141.21107] }, // from the terrain data
    { m: 565, name: "Highland", lift: "Summit Express base", at: [43.08405, 141.20424] }, // from the terrain data
    { m: 655, name: "Paradise", lift: "Paradise Lift top", folded: true, at: [43.08085, 141.20426] }, // from the terrain data
    { m: 990, name: "Highland Top", lift: "Summit Express top", at: [43.07535, 141.19684] }, // from the terrain data. The published 1,023 m is the summit of Mt. Teine, above the lifts
  ],
  main: 990,
  fogSpot: [43.07535, 141.19684],

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "resorts/sapporo-teine/model.json",
  view3d: {
    turn: 16, tilt: 10, wide: { zoom: 0.93, x: 0, y: -0.05 }, phone: { zoom: 0.93, x: 0, y: 0 },
    wind: { east: 156, south: -166, altitude: 740, size: 0.5 },
  },
  pictures: { dark: "resorts/sapporo-teine/dark.webp", light: "resorts/sapporo-teine/light.webp" },
  space: {
    square: "54TWN", origin: [43.0867, 141.204], perDegree: [111095.59, 81426.29],
    edge: [279, -2034, 231, -2035, 209, -2026, 156, -1978, 91, -1878, 51, -1740, -21, -1615, -26, -1592, 7, -1404, 50, -1318, 72, -1225, 63, -1130, 12, -1021, 4, -974, 8, -926, 66, -822, 93, -730, 91, -514, 83, -467, 57, -400, -127, -91, -158, 24, -249, 219, -259, 315, -294, 404, -402, 532, -455, 612, -574, 762, -600, 854, -715, 1118, -747, 1258, -745, 1330, -684, 1512, -632, 1561, -252, 1709, -83, 1799, 54, 1842, 159, 1900, 247, 1981, 289, 2004, 408, 2006, 430, 2000, 469, 1971, 494, 1932, 510, 1813, 503, 1765, 473, 1728, 400, 1666, 326, 1572, 290, 1483, 284, 1387, 300, 1317, 331, 1252, 378, 1198, 470, 1121, 542, 1025, 550, 979, 538, 884, 549, 789, 576, 722, 644, 624, 650, 576, 627, 510, 572, 432, 506, 362, 429, 240, 360, 87, 344, -32, 376, -147, 434, -224, 491, -267, 577, -308, 694, -428, 724, -518, 726, -566, 696, -755, 713, -921, 694, -964, 629, -1035, 604, -1076, 563, -1213, 514, -1323, 509, -1443, 546, -1581, 539, -1652, 452, -1850, 420, -1965, 350, -2029],
  },
  report: "https://sapporo-teine.com/snow/lang/en/trailstatus",
  cams: "https://sapporo-teine.com/snow/lang/en/trailstatus",
  // Lengths and how the cable holds the chairs: skiresort.com. The escalator is measured on the map.
  lifts: {
    source: "ownpage", id: "sapporo-teine", page: "https://sapporo-teine.com/snow/lang/en/trailstatus",
    list: [
      { id: "Summit Express", name: "Summit Express", type: "chair", seats: 4, grip: "detachable", length: 1140 },
      { id: "PANORAMA No.1", name: "Panorama 1", type: "chair", seats: 2, grip: "fixed", length: 995 },
      { id: "PANORAMA No.2", name: "Panorama 2", type: "chair", seats: 2, grip: "detachable", length: 970 },
      { id: "PARADISE", name: "Paradise Lift", type: "chair", seats: 2, grip: "detachable", length: 470 },
      { id: "EIGHT gondola", name: "Eight Gondola", type: "gondola", seats: 8, grip: "detachable", length: 1430 },
      { id: "SHIRAKABA No.1 A", name: "Shirakaba 1 (A)", type: "chair", seats: 2, grip: "fixed", length: 480, entries: ["SHIRAKABA No.1"] },
      { id: "SHIRAKABA No.1 B", name: "Shirakaba 1 (B)", type: "chair", seats: 2, grip: "fixed", length: 480, entries: ["SHIRAKABA No.1"] },
      { id: "SHIRAKABA No.2", name: "Shirakaba 2", type: "chair", seats: 2, grip: "fixed", length: 255 },
      { id: "SHIRAKABA No.3", name: "Shirakaba 3", type: "chair", seats: 2, grip: "fixed", length: 305 },
      { id: "SEIKADAI No.1", name: "Seikadai 1", type: "chair", seats: 3, grip: "fixed", length: 495 },
      { id: "Snow Escalater", name: "Snow Escalator", type: "carpet", seats: 1, grip: "fixed", length: 117, measured: true, parts: [] },
    ],
  },
  station: { source: "jma", id: "14163", archive: "s47412", name: "Sapporo", word: "city", m: 17, far: true }, // the nearest with snow depth, wind and temperature; Yamaguchi (14116, 7 km) has no snow depth. `far`: too far below to say how warm the slopes are
  gauge: { source: "jma", id: "14157", name: "Mt. Teine", m: 576 }, // on the slopes. It only measures precipitation, and only its rain counts
  // No `history`: Sapporo's station tells little about the slopes, so the page shows the plain forecast (docs/temperature.md)
  done: { view: 106, pictures: 106, temperature: 106 },
};
