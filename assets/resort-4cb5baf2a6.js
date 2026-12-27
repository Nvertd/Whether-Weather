// Everything about Okushiga Kogen that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-6df138d8b4.js";

export default {
  words,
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

  view3d: { turn: 57, tilt: 34, wind: { east: -155, south: -792, altitude: 1852, size: 0.5 } },
  pictures: { dark: "assets/dark-bad1f3cf99.webp", light: "assets/light-e4d2d285cb.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://okushigakogenresort.com/winter",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  // Lift 6 isn't in that list. okushigakogenresort.com/winter/ski says that it does not run; its length is measured on the map.
  lifts: {
    source: "shigakogen", id: "okushigakogen",
    list: [
      { id: "47", name: "Okushiga Gondola", type: "gondola", seats: 8, grip: "detachable", length: 1917, ride: 6 },
      { id: "48", name: "Okushiga 1", type: "chair", seats: 2, grip: "fixed", length: 824, ride: 9 },
      { id: "49", name: "Okushiga 2", type: "chair", seats: 2, grip: "detachable", length: 1555, ride: 6 },
      { id: "50", name: "Okushiga 3", type: "chair", seats: 2, grip: "detachable", length: 527, ride: 2 },
      { id: "51", name: "Okushiga 4", type: "chair", seats: 2, grip: "fixed", length: 376, ride: 3 },
      { id: "okushiga-6", name: "Okushiga 6", type: "chair", seats: 2, grip: "fixed", length: 645, measured: true, without: { status: "SUSPENDED", comment: "The resort says that it doesn’t run this winter" } },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
