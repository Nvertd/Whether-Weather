// Everything about Maruike that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-9472b8f12b.js";

export default {
  words,
  id: "maruike",
  name: "Maruike",
  also: "丸池",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7151, 138.4893],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1465, name: "Maruike Base", lift: "Triple 1 base", at: [36.71612, 138.48897] },
    { m: 1495, name: "Second Slope", lift: "Pair 2 top", at: [36.71624, 138.48744] },
    { m: 1565, name: "Maruike Top", lift: "Triple 1 top", at: [36.71404, 138.48922] },
  ],
  main: 1565,
  fogSpot: [36.71404, 138.48922],

  view3d: { turn: 358, tilt: 20, wind: { east: -1662, south: 1364, altitude: 1507, size: 0.5 } },
  pictures: { dark: "assets/dark-f75ebc38c5.webp", light: "assets/light-ebab4dbe57.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "maruike",
    list: [
      { id: "5", name: "Maruike 1", type: "chair", seats: 3, grip: "fixed", length: 269, ride: 2 },
      { id: "6", name: "Maruike 2", type: "chair", seats: 2, grip: "fixed", length: 132, ride: 1 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
