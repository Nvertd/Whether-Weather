// Everything about Yakebitaiyama that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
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

  pictures: { dark: "resorts/yakebitaiyama/dark.webp", light: "resorts/yakebitaiyama/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.princehotels.co.jp/ski/shiga/winter/",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  done: { pictures: 95 },
};
