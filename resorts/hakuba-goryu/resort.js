// Everything about Hakuba Goryu that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "hakuba-goryu",
  name: "Hakuba Goryu",
  also: "白馬五竜",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6631, 137.8333],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 820, name: "Toomi", lift: "gondola base", at: [36.66367, 137.83498] }, // the published top less the published rise
    { m: 1120, name: "Iimori", lift: "Cosmo Four top", at: [36.66704, 137.82648] }, // from the terrain data
    { m: 1515, name: "Alps-daira", lift: "gondola top", known: "Alps-daira (Gondola Top)", at: [36.66351, 137.81452] },
    { m: 1640, name: "Upper Alps-daira", lift: "Alps 4 top", at: [36.65917, 137.81107] }, // from the terrain data
  ],
  main: 1515,
  fogSpot: [36.65917, 137.81107],

  pictures: { dark: "resorts/hakuba-goryu/dark.webp", light: "resorts/hakuba-goryu/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hakubaescal.com/winter-en/",
  cams: "https://www.hakubaescal.com/winter-en/live/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { pictures: 95 },
};
