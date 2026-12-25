// Everything about Hakuba Cortina that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "hakuba-cortina",
  name: "Hakuba Cortina",
  also: "白馬コルチナ",
  place: "Otari, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7784, 137.8809],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 872, name: "Hotel Green Plaza", lift: "Cortina 2 base", at: [36.77644, 137.88736] },
    { m: 1090, name: "Ikenota", lift: "Cortina 2 top", at: [36.78184, 137.87742] }, // from the terrain data
    { m: 1345, name: "Itadaira", lift: "Cortina 5 top", at: [36.78655, 137.87974] }, // from the terrain data
    { m: 1402, name: "Hieda", lift: "Cortina 4 top", at: [36.78302, 137.87035] },
  ],
  main: 1402,
  fogSpot: [36.78302, 137.87035],

  pictures: { dark: "resorts/hakuba-cortina/dark.webp", light: "resorts/hakuba-cortina/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hgp.co.jp/cortina/ski/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { pictures: 95 },
};
