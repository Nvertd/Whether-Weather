// Everything about Shibutoge that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-2bbcee61a5.js";

export default {
  words,
  id: "shibutoge",
  name: "Shibutoge",
  also: "渋峠",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.6688, 138.5291],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 2105, name: "King Course", lift: "Sky Lift 3 base", at: [36.67195, 138.52039] }, // from the terrain data
    { m: 2155, name: "Shibutoge Hotel", lift: "Romance Lift base", at: [36.66689, 138.53381] }, // from the terrain data
    { m: 2300, name: "Yokoteyama Summit", lift: "Romance Lift top", at: [36.67031, 138.52503] },
  ],
  main: 2300,
  fogSpot: [36.67031, 138.52503],

  view3d: { turn: 116, tilt: 10, wind: { east: 1474, south: 738, altitude: 2280, size: 0.5 } },
  pictures: { dark: "assets/dark-44f2659176.webp", light: "assets/light-2497e71f2b.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://yokoteyama2307.com/",
  cams: "https://yokoteyama2307.com/live_camera/",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "yokoteyama-shibutoge",
    list: [
      { id: "74", name: "Romance Lift", type: "chair", seats: 2, grip: "fixed", length: 892, ride: 8 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
