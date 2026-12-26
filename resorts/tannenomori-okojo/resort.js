// Everything about Tannenomori Okojo that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "tannenomori-okojo",
  name: "Tannenomori Okojo",
  also: "タンネの森オコジョ",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7334, 138.5144],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1660, name: "Okojo Base", lift: "Quad 8 base", at: [36.73353, 138.51199] },
    { m: 1770, name: "Okojo Slope", lift: "Quad 8 top", at: [36.73098, 138.51582] },
    { m: 1815, name: "Forest Top", lift: "top of the forest run", at: [36.73028, 138.5154] },
  ],
  main: 1770,
  fogSpot: [36.73098, 138.51582],

  view3d: { turn: 277, tilt: 24, wind: { east: 596, south: -476, altitude: 1743, size: 0.5 } },
  pictures: { dark: "resorts/tannenomori-okojo/dark.webp", light: "resorts/tannenomori-okojo/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "tannenomoriokojo",
    list: [
      { id: "28", name: "Okojo Quad", type: "chair", seats: 4, grip: "detachable", length: 464, ride: 2 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
