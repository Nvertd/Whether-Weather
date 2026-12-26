// Everything about Hoppo Bunadaira that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "hoppo-bunadaira",
  name: "Hoppo Bunadaira",
  also: "発哺ブナ平",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7222, 138.5037],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1330, name: "Bunadaira Base", lift: "gondola base", at: [36.7215, 138.49798] },
    { m: 1450, name: "Middle Slope", lift: "halfway down the main run", at: [36.72097, 138.50253] }, // from the terrain data
    { m: 1570, name: "Hoppo Onsen", lift: "gondola top", at: [36.72371, 138.50885] },
  ],
  main: 1570,
  fogSpot: [36.72371, 138.50885],

  view3d: { turn: 254, tilt: 10, wind: { east: -340, south: 596, altitude: 1476, size: 0.5 } },
  pictures: { dark: "resorts/hoppo-bunadaira/dark.webp", light: "resorts/hoppo-bunadaira/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "hoppobunadaira",
    list: [
      { id: "15", name: "Bunadaira Gondola", type: "gondola", seats: 4, grip: "detachable", length: 1047, ride: 6 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
