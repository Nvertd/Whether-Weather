// Everything about Yokoteyama that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-c6677bc6ec.js";

export default {
  words,
  id: "yokoteyama",
  name: "Yokoteyama",
  also: "横手山",
  place: "Yamanouchi, Nagano, Japan",
  area: "Shiga Kogen",
  at: [36.6779, 138.5114],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 1705, name: "Yokoteyama Base", lift: "Sky Lift 1 base", at: [36.68347, 138.49966] },
    { m: 1830, name: "Slope 2 Base", lift: "Sky Lift 1 top", at: [36.67778, 138.50979] }, // from the terrain data
    { m: 1955, name: "Queen Course", lift: "Lift 6 top", folded: true, at: [36.68147, 138.51717] }, // from the terrain data
    { m: 2105, name: "Jumbo Course", lift: "Sky Lift 2 top", at: [36.67216, 138.52049] }, // from the terrain data
    { m: 2300, name: "Yokoteyama Summit", lift: "Sky Lift 3 top", at: [36.67041, 138.52378] },
  ],
  main: 2105,
  fogSpot: [36.67041, 138.52378],

  view3d: { turn: 290, tilt: 10, wind: { east: -12, south: -289, altitude: 1977, size: 0.5 } },
  pictures: { dark: "assets/dark-476c2535a2.webp", light: "assets/light-551bfa1e28.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://yokoteyama2307.com/",
  cams: "https://yokoteyama2307.com/live_camera/",
  // Lengths and ride times come with the status. A lift that is faster than 2.6 m/s lets go of the cable in the stations.
  lifts: {
    source: "shigakogen", id: "yokoteyama-shibutoge",
    list: [
      { id: "67", name: "Sky Lift 1 (A)", type: "chair", seats: 2, grip: "fixed", length: 1122, ride: 9, parts: ["Sky Lift 1"] },
      { id: "68", name: "Sky Lift 1 (B)", type: "chair", seats: 2, grip: "fixed", length: 1122, ride: 9, parts: ["Sky Lift 1"] },
      { id: "69", name: "Sky Lift 2", type: "chair", seats: 3, grip: "detachable", length: 1103, ride: 5 },
      { id: "70", name: "Sky Lift 3", type: "chair", seats: 2, grip: "fixed", length: 409, ride: 3 },
      { id: "71", name: "Yokoteyama 4", type: "chair", seats: 2, grip: "fixed", length: 359, ride: 3 },
      { id: "72", name: "Yokoteyama 5", type: "chair", seats: 1, grip: "fixed", length: 391, ride: 4 },
      { id: "73", name: "Yokoteyama 6", type: "chair", seats: 1, grip: "fixed", length: 616, ride: 6 },
    ],
  },
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  snow: "hasuike", // js/sources/hasuike.js: the depth read every morning in the middle of Shiga Kogen
  done: { temperature: 102, pictures: 100 },
};
