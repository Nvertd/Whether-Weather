// Everything about Ichinose Family that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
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

  pictures: { dark: "resorts/ichinose-family/dark.webp", light: "resorts/ichinose-family/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.shigakogen.gr.jp/ski-info-jpn.html",
  cams: "https://www.shigakogen.gr.jp/live/index.html",
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  done: { pictures: 95 },
};
