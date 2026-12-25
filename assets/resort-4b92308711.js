// Everything about Hakuba47 that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "hakuba47",
  name: "Hakuba47",
  also: "白馬47",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6726, 137.8219],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 820, name: "47 Base", lift: "gondola base", at: [36.68456, 137.82773] },
    { m: 1180, name: "Minos", lift: "gondola top", at: [36.67649, 137.81666] }, // from the terrain data
    { m: 1450, name: "Upper slopes", lift: "Line C top", at: [36.66975, 137.81927] }, // from the terrain data
    { m: 1614, name: "Summit", lift: "Line E top", at: [36.66154, 137.81118] },
  ],
  main: 1614,
  fogSpot: [36.66154, 137.81118],

  pictures: { dark: "assets/dark-f46af80cca.webp", light: "assets/light-581c54e156.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hakuba47.co.jp/winter/en/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { pictures: 95 },
};
