// Everything about Sun Valley that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-afb73f13ff.js";

export default {
  words,
  id: "sun-valley",
  name: "Sun Valley",
  also: "サンバレー",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7154, 138.4841],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1415, name: "Sun Valley Base", lift: "Hosaka quad base", at: [36.71616, 138.48338] },
    { m: 1490, name: "Beginner Course", lift: "top of the beginner run", at: [36.71445, 138.48545] }, // from the terrain data
    { m: 1585, name: "Sun Valley Top", lift: "Hosaka quad top", at: [36.71292, 138.48701] },
  ],
  main: 1585,
  fogSpot: [36.71292, 138.48701],

  view3d: { turn: 308, tilt: 10, wind: { east: -1968, south: 1490, altitude: 1513, size: 0.5 } },
  pictures: { dark: "assets/dark-435810d381.webp", light: "assets/light-62bad54325.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "sunvalley",
    list: [
      { id: "1", name: "Hosaka Quad", type: "chair", seats: 4, grip: "detachable", length: 518, ride: 3 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
