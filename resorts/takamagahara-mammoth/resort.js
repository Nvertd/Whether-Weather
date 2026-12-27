// Everything about Takamagahara Mammoth that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words.js";

export default {
  words,
  id: "takamagahara-mammoth",
  name: "Takamagahara Mammoth",
  also: "高天ヶ原マンモス",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7305, 138.515],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1670, name: "Takamagahara Base", lift: "quad base", at: [36.73121, 138.50866] },
    { m: 1730, name: "Lower Slope", lift: "Triple 2 top", at: [36.72954, 138.5115] },
    { m: 1900, name: "Mammoth Top", lift: "quad top", at: [36.72898, 138.51745] },
  ],
  main: 1900,
  fogSpot: [36.72898, 138.51745],

  view3d: { turn: 298, tilt: 18, wind: { east: 347, south: -257, altitude: 1745, size: 0.5 } },
  pictures: { dark: "resorts/takamagahara-mammoth/dark.webp", light: "resorts/takamagahara-mammoth/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "takamagahara",
    list: [
      { id: "20", name: "Takamagahara Quad", type: "chair", seats: 4, grip: "detachable", length: 855, ride: 4 },
      { id: "21B", name: "Takamagahara 2", type: "chair", seats: 3, grip: "fixed", length: 324, ride: 3 },
      { id: "22", name: "Takamagahara 3", type: "chair", seats: 2, grip: "fixed", length: 343, ride: 3 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
