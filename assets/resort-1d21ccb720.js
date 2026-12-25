// Everything about Hakuba Sanosaka that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "hakuba-sanosaka",
  name: "Hakuba Sanosaka",
  also: "白馬さのさか White Resort",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6233, 137.8359],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 800, name: "Sanosaka Base", lift: "Quad 2 base", at: [36.6282, 137.84181] }, // from the terrain data
    { m: 1000, name: "Paradise", lift: "Quad 2 top", at: [36.62061, 137.83705] }, // from the terrain data
    { m: 1090, name: "Lake Down", lift: "Quad 3 top", at: [36.6191, 137.83194] }, // from the terrain data
    { m: 1150, name: "New Paradise", lift: "Pair 5 top", at: [36.61982, 137.82999] }, // from the terrain data
  ],
  main: 1090,
  fogSpot: [36.61982, 137.82999],

  report: "https://sanosaka.jp/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
};
