// Everything about Ichinose Diamond that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "ichinose-diamond",
  name: "Ichinose Diamond",
  also: "一の瀬ダイヤモンド",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7396, 138.5099],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1595, name: "Diamond Base", lift: "quad base", at: [36.74033, 138.51276] },
    { m: 1620, name: "Family Link", lift: "Diamond pair top", at: [36.73871, 138.51271] }, // from the terrain data
    { m: 1700, name: "Diamond Top", lift: "quad top", at: [36.7406, 138.50738] },
  ],
  main: 1700,
  fogSpot: [36.7406, 138.50738],

  view3d: { turn: 149, tilt: 34, wind: { east: 361, south: -1311, altitude: 1651, size: 0.5 } },
  pictures: { dark: "resorts/ichinose-diamond/dark.webp", light: "resorts/ichinose-diamond/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "ichinosediamond",
    list: [
      { id: "30", name: "Diamond Quad", type: "chair", seats: 4, grip: "detachable", length: 474, ride: 2 },
      { id: "29", name: "Diamond Pair", type: "chair", seats: 2, grip: "fixed", length: 100, ride: 1 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
