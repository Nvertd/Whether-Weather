// Everything about Jiigatake that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "jiigatake",
  name: "Jiigatake",
  also: "爺ガ岳",
  place: "Omachi, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.5605, 137.7968],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 940, name: "Jiigatake Base", lift: "Pair 1 base", at: [36.55894, 137.80272] },
    { m: 1030, name: "Echo", lift: "Pair 1 top", at: [36.56167, 137.79796] }, // from the terrain data
    { m: 1185, name: "Raicho", lift: "Pair 3 top", at: [36.56282, 137.79052] }, // from the terrain data
  ],
  main: 1185,
  fogSpot: [36.56282, 137.79052],

  report: "https://jiigatake.com/gelande/",
  station: { source: "jma", id: "48191", name: "Omachi", word: "city", m: 783 },
};
