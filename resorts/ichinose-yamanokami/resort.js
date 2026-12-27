// Everything about Ichinose Yamanokami that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "ichinose-yamanokami",
  name: "Ichinose Yamanokami",
  also: "一の瀬山の神",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7424, 138.5103],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1595, name: "Yamanokami Base", lift: "Yamanokami 2 base", at: [36.74324, 138.51426] },
    { m: 1660, name: "Shirakaba Trail", lift: "link to Yakebitaiyama", at: [36.74228, 138.51073] }, // from the terrain data
    { m: 1700, name: "Yamanokami Top", lift: "Yamanokami 2 top", at: [36.74115, 138.50694] },
  ],
  main: 1700,
  fogSpot: [36.74115, 138.50694],

  view3d: { turn: 278, tilt: 34, wind: { east: 300, south: -1581, altitude: 1688, size: 0.5 } },
  pictures: { dark: "resorts/ichinose-yamanokami/dark.webp", light: "resorts/ichinose-yamanokami/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "ichinoseyamanokami",
    list: [
      { id: "32", name: "Yamanokami 2", type: "chair", seats: 2, grip: "fixed", length: 711, ride: 7 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
