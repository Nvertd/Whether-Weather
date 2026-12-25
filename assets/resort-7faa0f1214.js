// Everything about Kashimayari that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "kashimayari",
  name: "Kashimayari",
  also: "鹿島槍",
  place: "Omachi, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.5995, 137.8293],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 850, name: "Nakatsuna", lift: "Quad 6 base", at: [36.59453, 137.83826] }, // from the terrain data
    { m: 1130, name: "Central Plaza", lift: "Quad 1 base", at: [36.59812, 137.8249] },
    { m: 1320, name: "Tomi Grand View", lift: "Quad 1 top", at: [36.60618, 137.82692] },
  ],
  main: 1320,
  fogSpot: [36.60618, 137.82692],

  report: "https://www.kashimayari.net/snow/",
  cams: "https://www.kashimayari.net/snow/fields/#cams",
  station: { source: "jma", id: "48191", name: "Omachi", word: "city", m: 783 },
};
