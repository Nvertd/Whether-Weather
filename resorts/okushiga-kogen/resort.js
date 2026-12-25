// Everything about Okushiga Kogen that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
  id: "okushiga-kogen",
  name: "Okushiga Kogen",
  also: "奥志賀高原",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.7704, 138.5232],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1475, name: "Okushiga Base", lift: "gondola base", at: [36.76637, 138.53511] }, // from the terrain data
    { m: 1840, name: "Expert Course", lift: "Pair 2 top", at: [36.77152, 138.51439] }, // from the terrain data
    { m: 1950, name: "Downhill Course", lift: "gondola top", known: "Downhill Course (Gondola Top)", at: [36.7661, 138.51462] }, // from the terrain data
    { m: 2000, name: "Yakebitai Link", lift: "Pair 4 top", at: [36.76279, 138.5113] },
  ],
  main: 1950,
  fogSpot: [36.76279, 138.5113],

  pictures: { dark: "resorts/okushiga-kogen/dark.webp", light: "resorts/okushiga-kogen/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://okushigakogenresort.com/winter",
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  done: { pictures: 95 },
};
