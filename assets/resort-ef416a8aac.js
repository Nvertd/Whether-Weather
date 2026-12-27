// Everything about Yakebitaiyama that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-c149d2b036.js";

export default {
  words,
  id: "yakebitaiyama",
  name: "Yakebitaiyama",
  also: "焼額山",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7527, 138.5181],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1555, name: "Prince Hotel", lift: "Gondola 1 base", at: [36.7516, 138.52938] },
    { m: 1795, name: "Karamatsu", lift: "No. 2 high-speed top", at: [36.7521, 138.51229] }, // from the terrain data
    { m: 2000, name: "Yakebitaiyama Top", lift: "top of both gondolas", at: [36.76082, 138.51192] },
  ],
  main: 2000,
  fogSpot: [36.76082, 138.51192],

  view3d: { turn: 137, tilt: 34, wind: { east: -304, south: 1101, altitude: 1773, size: 0.5 } },
  pictures: { dark: "assets/dark-9d2aea8e7d.webp", light: "assets/light-4f64975f9f.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.princehotels.co.jp/ski/shiga/winter/",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "yakebitaiyama",
    list: [
      { id: "36", name: "Gondola 1", type: "gondola", seats: 8, grip: "detachable", length: 1925, ride: 5 },
      { id: "37", name: "Gondola 2", type: "gondola", seats: 6, grip: "detachable", length: 2121, ride: 7 },
      { id: "39", name: "Yakebitai 2", type: "chair", seats: 4, grip: "detachable", length: 992, ride: 4 },
      { id: "40", name: "Yakebitai 3", type: "chair", seats: 4, grip: "detachable", length: 1031, ride: 4 },
      { id: "45", name: "Yakebitai 4", type: "chair", seats: 2, grip: "fixed", length: 956, ride: 7 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
