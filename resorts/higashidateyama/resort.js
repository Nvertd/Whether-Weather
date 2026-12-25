// Everything about Higashidateyama that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "higashidateyama",
  name: "Higashidateyama",
  also: "東館山",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7264, 138.5165],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1540, name: "Hoppo Onsen", lift: "gondola base", at: [36.7246, 138.50722] },
    { m: 1700, name: "Olympic Course", lift: "foot of the Olympic run", at: [36.72605, 138.51246] }, // from the terrain data
    { m: 1980, name: "Higashidateyama Top", lift: "gondola top", at: [36.72934, 138.52024] },
  ],
  main: 1980,
  fogSpot: [36.72934, 138.52024],

  view3d: { turn: 255, tilt: 10, wind: { east: 582, south: 111, altitude: 1805, size: 0.5 } },
  pictures: { dark: "resorts/higashidateyama/dark.webp", light: "resorts/higashidateyama/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "higashitateyama",
    list: [
      { id: "16", name: "Higashidateyama Gondola", type: "gondola", seats: 4, grip: "detachable", length: 1384, ride: 6 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
