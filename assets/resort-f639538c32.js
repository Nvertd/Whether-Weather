// Everything about Kumanoyu that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-5d2f3a3f1c.js";

export default {
  words,
  id: "kumanoyu",
  name: "Kumanoyu",
  also: "熊の湯",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.6794, 138.496],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1690, name: "Kumanoyu Base", lift: "Quad 3 base", at: [36.68266, 138.49651] },
    { m: 1770, name: "Shirakaba Course", lift: "Pair 1 top", at: [36.68234, 138.4922] }, // from the terrain data
    { m: 1880, name: "Slope 4", lift: "Pair 4 top", at: [36.67729, 138.4924] }, // from the terrain data
    { m: 1960, name: "Kumanoyu Top", lift: "Quad 3 top", at: [36.67551, 138.49948] },
  ],
  main: 1960,
  fogSpot: [36.67551, 138.49948],

  view3d: { turn: 354, tilt: 34, wind: { east: -1576, south: -535, altitude: 1808, size: 0.5 } },
  pictures: { dark: "assets/dark-3ed28ab7ef.webp", light: "assets/light-548f7c24bd.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.kumanoyu.co.jp/lift/",
  cams: "https://www.kumanoyu.co.jp/lift/",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "kumanoyu",
    list: [
      { id: "60", name: "Kumanoyu 1", type: "chair", seats: 2, grip: "fixed", length: 329, ride: 3 },
      { id: "61", name: "Kumanoyu 2A", type: "chair", seats: 2, grip: "fixed", length: 905, ride: 8 },
      { id: "62", name: "Kumanoyu 2B", type: "chair", seats: 2, grip: "fixed", length: 905, ride: 8 },
      { id: "64", name: "Kumanoyu 3", type: "chair", seats: 4, grip: "detachable", length: 910, ride: 4 },
      { id: "65", name: "Kumanoyu 4", type: "chair", seats: 2, grip: "fixed", length: 704, ride: 6 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
