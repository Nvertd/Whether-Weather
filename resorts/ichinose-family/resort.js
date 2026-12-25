// Everything about Ichinose Family that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "ichinose-family",
  name: "Ichinose Family",
  also: "一の瀬ファミリー",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7361, 138.5201],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1620, name: "Ichinose Base", lift: "quad base", at: [36.73874, 138.51357] },
    { m: 1760, name: "Lower Front Slope", lift: "Pair 2B top", at: [36.73573, 138.51908] },
    { m: 1940, name: "Ichinose Top", lift: "quad top", at: [36.73373, 138.52304] },
  ],
  main: 1940,
  fogSpot: [36.73373, 138.52304],

  view3d: { turn: 292, tilt: 20, wind: { east: 864, south: -944, altitude: 1752, size: 0.5 } },
  pictures: { dark: "resorts/ichinose-family/dark.webp", light: "resorts/ichinose-family/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "ichinosefamily",
    list: [
      { id: "23", name: "Ichinose Quad", type: "chair", seats: 4, grip: "detachable", length: 1052, ride: 4 },
      { id: "24", name: "Ichinose 2A", type: "chair", seats: 2, grip: "fixed", length: 376, ride: 3 },
      { id: "25", name: "Ichinose 2B", type: "chair", seats: 2, grip: "fixed", length: 596, ride: 6 },
      { id: "26", name: "Ichinose 3", type: "chair", seats: 4, grip: "detachable", length: 1014, ride: 4 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
