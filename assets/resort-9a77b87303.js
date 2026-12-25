// Everything about Hakuba Iwatake that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "hakuba-iwatake",
  name: "Hakuba Iwatake",
  also: "白馬岩岳",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7175, 137.8536],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 750, name: "Iwatake Village", lift: "gondola base", at: [36.71705, 137.85862] },
    { m: 1100, name: "Hitotoki-no-Mori", lift: "5-sen South base", at: [36.72222, 137.83767] },
    { m: 1289, name: "Mountain Harbor", lift: "gondola top", known: "Mountain Harbor (Gondola Top)", at: [36.72835, 137.84034] },
  ],
  main: 1289,
  fogSpot: [36.72835, 137.84034],

  report: "https://iwatake-mountain-resort.com/",
  cams: "https://iwatake.panomax.com/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
};
