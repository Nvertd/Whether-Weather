// Everything about Giant that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-202acdd852.js";

export default {
  words,
  id: "giant",
  name: "Giant",
  also: "ジャイアント",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7165, 138.4947],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1330, name: "Giant Base", lift: "Giant pair base", at: [36.72052, 138.49625] },
    { m: 1490, name: "Yama-no-Eki", lift: "gondola top", at: [36.72015, 138.49204] }, // from the terrain data
    { m: 1590, name: "Giant Top", lift: "Giant pair top", at: [36.71252, 138.49659] },
  ],
  main: 1590,
  fogSpot: [36.71252, 138.49659],

  view3d: { turn: 350, tilt: 10, wind: { east: -966, south: 1270, altitude: 1492, size: 0.5 } },
  pictures: { dark: "assets/dark-a6247e6933.webp", light: "assets/light-09752fc84d.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  // The gondola joins Hasuike and Giant, so both have it.
  lifts: {
    source: "shigakogen", id: "giant",
    list: [
      { id: "11", name: "Giant", type: "chair", seats: 2, grip: "fixed", length: 931, ride: 7 },
      { id: "12", name: "Yama-no-Eki Gondola", type: "gondola", seats: 8, grip: "detachable", length: 402, ride: 4 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
