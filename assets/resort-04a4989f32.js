// Everything about Nishidateyama that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-fd93159984.js";

export default {
  words,
  id: "nishidateyama",
  name: "Nishidateyama",
  also: "西館山",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7273, 138.5022],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1330, name: "Nishidate Base", lift: "Nishitateyama quad base", at: [36.72187, 138.49741] }, // from the terrain data
    { m: 1460, name: "World Cup Course", lift: "Hoodie quad base", at: [36.72561, 138.49963] },
    { m: 1680, name: "Takamagahara Side", lift: "Triple 2 base", at: [36.73159, 138.507] }, // from the terrain data
    { m: 1730, name: "Nishidateyama Top", lift: "Hoodie quad top", at: [36.731, 138.50431] },
  ],
  main: 1730,
  fogSpot: [36.731, 138.50431],

  view3d: { turn: 237, tilt: 18, wind: { east: -426, south: -2, altitude: 1625, size: 0.5 } },
  pictures: { dark: "assets/dark-ff596df5e9.webp", light: "assets/light-bc01d13821.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "nishitateyma",
    list: [
      { id: "17", name: "Nishidateyama Quad", type: "chair", seats: 4, grip: "detachable", length: 603, ride: 3 },
      { id: "18", name: "Hoodie Quad", type: "chair", seats: 4, grip: "detachable", length: 787, ride: 3 },
      { id: "19", name: "Nishidateyama 2", type: "chair", seats: 3, grip: "fixed", length: 237, ride: 2 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
