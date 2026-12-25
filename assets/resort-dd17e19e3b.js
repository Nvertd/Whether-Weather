// Everything about Hakuba47 that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-dd33506947.js";

export default {
  words,
  id: "hakuba47",
  name: "Hakuba47",
  also: "白馬47",
  place: "Hakuba, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.6726, 137.8219],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 820, name: "47 Base", lift: "gondola base", at: [36.68456, 137.82773] },
    { m: 1180, name: "Minos", lift: "gondola top", at: [36.67649, 137.81666] }, // from the terrain data
    { m: 1450, name: "Upper slopes", lift: "Line C top", at: [36.66975, 137.81927] }, // from the terrain data
    { m: 1614, name: "Summit", lift: "Line E top", at: [36.66154, 137.81118] },
  ],
  main: 1614,
  fogSpot: [36.66154, 137.81118],

  view3d: { turn: 20, tilt: 10, wind: { east: -382, south: -425, altitude: 1322, size: 0.5 } },
  pictures: { dark: "assets/dark-74ec91af92.webp", light: "assets/light-e54c250609.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hakuba47.co.jp/winter/en/",
  // Lengths: surfsnow.jp/guide/htm/r0061gc1.htm. How the cable holds the chairs: skiresort.com.
  lifts: {
    source: "gelandemap", area: 252, page: "https://www.hakubavalley.com/en/weather_en/detail_hakuba47_en/",
    list: [
      { id: 3, name: "47 Line 8 Gondola", type: "gondola", seats: 8, grip: "detachable", length: 1456 },
      { id: 4, name: "47 Line A/B", type: "chair", seats: 2, grip: "fixed", length: 595 },
      { id: 5, name: "47 Line C", type: "chair", seats: 4, grip: "detachable", length: 1228 },
      { id: 6, name: "47 Line D", type: "chair", seats: 2, grip: "fixed", length: 993 },
      { id: 7, name: "47 Line E", type: "chair", seats: 2, grip: "detachable", length: 1036 },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { pictures: 100 },
};
