// Everything about Terakoya that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-9c7a913575.js";

export default {
  words,
  id: "terakoya",
  name: "Terakoya",
  also: "寺小屋",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7301, 138.5261],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1905, name: "Terakoya Base", lift: "quad base", at: [36.73105, 138.5266] },
    { m: 1975, name: "Link Course", lift: "Pair 1 top", at: [36.73009, 138.52142] }, // from the terrain data
    { m: 2060, name: "Terakoya Top", lift: "quad top", at: [36.72591, 138.53119] },
  ],
  main: 2060,
  fogSpot: [36.72591, 138.53119],

  view3d: { turn: 264, tilt: 34, wind: { east: 1699, south: -156, altitude: 1981, size: 0.5 } },
  pictures: { dark: "assets/dark-6a92dbf3f6.webp", light: "assets/light-cfbaa25593.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "terakoya",
    list: [
      { id: "33", name: "Terakoya Quad", type: "chair", seats: 4, grip: "detachable", length: 725, ride: 3 },
      { id: "34", name: "Terakoya 1", type: "chair", seats: 2, grip: "fixed", length: 394, ride: 4 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
