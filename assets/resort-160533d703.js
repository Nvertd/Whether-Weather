// Everything about Terakoya that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "terakoya",
  name: "Terakoya",
  also: "寺小屋",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7301, 138.5261],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1905, name: "Terakoya Base", lift: "quad base", at: [36.73105, 138.5266] },
    { m: 1975, name: "Link Course", lift: "Pair 1 top", at: [36.73009, 138.52142] }, // from the terrain data
    { m: 2060, name: "Terakoya Top", lift: "quad top", at: [36.72591, 138.53119] },
  ],
  main: 2060,
  fogSpot: [36.72591, 138.53119],

  pictures: { dark: "assets/dark-0fc5adcca9.webp", light: "assets/light-11980f45b4.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  done: { pictures: 95 },
};
