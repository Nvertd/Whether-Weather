// Everything about Hasuike that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-dce7032426.js";

export default {
  words,
  id: "hasuike",
  name: "Hasuike",
  also: "蓮池",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7152, 138.4932],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1490, name: "Yama-no-Eki", lift: "gondola top", at: [36.72015, 138.49204] }, // from the terrain data
    { m: 1573, name: "Hasuike Top", lift: "Hasuike triple top", at: [36.7128, 138.49111] },
    { m: 1590, name: "Giant Link", lift: "top of the run to Giant", at: [36.71252, 138.49659] },
  ],
  main: 1573,
  fogSpot: [36.71252, 138.49659],

  view3d: { turn: 346, tilt: 30, wind: { east: -1256, south: 1163, altitude: 1510, size: 0.5 } },
  pictures: { dark: "assets/dark-2073ca01a4.webp", light: "assets/light-c69f99e846.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  // The gondola joins Hasuike and Giant, so both have it.
  lifts: {
    source: "shigakogen", id: "hasuike",
    list: [
      { id: "7", name: "Hasuike", type: "chair", seats: 3, grip: "detachable", length: 421, ride: 2 },
      { id: "12", name: "Yama-no-Eki Gondola", type: "gondola", seats: 8, grip: "detachable", length: 402, ride: 4 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
