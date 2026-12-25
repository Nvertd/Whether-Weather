// Everything about Tsugaike that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "tsugaike",
  name: "Tsugaike",
  also: "栂池高原 Tsugaike Kogen Mountain Resort",
  place: "Otari, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7596, 137.8463],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 839, name: "Tsugaike Kogen", lift: "gondola base", at: [36.74962, 137.87084] },
    { m: 950, name: "Yuki-no-Hiroba", lift: "gondola middle station", folded: true, at: [36.7541, 137.86] }, // from the terrain data
    { m: 1290, name: "Shirakaba", lift: "Shirakaba quad top", at: [36.75853, 137.84863] }, // from the terrain data
    { m: 1582, name: "Tsuga-no-Mori", lift: "gondola top", known: "Tsuga-no-Mori (Gondola Top)", at: [36.76547, 137.83079] },
    { m: 1704, name: "Upper Tsuga-no-Mori", lift: "Tsuga 2 top", at: [36.76515, 137.83873] },
  ],
  main: 1582,
  fogSpot: [36.76515, 137.83873],

  report: "https://www.tsugaike.gr.jp/snow/slopes/",
  cams: "https://www.tsugaike.gr.jp/snow/livecamera/",
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
};
