// Everything about Hakuba Cortina that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-a2f4faeac3.js";

export default {
  words,
  id: "hakuba-cortina",
  name: "Hakuba Cortina",
  also: "白馬コルチナ",
  place: "Otari, Nagano, Japan",
  area: "Hakuba Valley",
  at: [36.7784, 137.8809],

  // Published altitudes (sources: docs/resorts.md). The marked ones are read from terrain data at the mapped lift or run, right to about 10 m: tools/altitudes.py
  bands: [
    { m: 872, name: "Hotel Green Plaza", lift: "Cortina 2 base", at: [36.77644, 137.88736] },
    { m: 1090, name: "Ikenota", lift: "Cortina 2 top", at: [36.78184, 137.87742] }, // from the terrain data
    { m: 1345, name: "Itadaira", lift: "Cortina 5 top", at: [36.78655, 137.87974] }, // from the terrain data
    { m: 1402, name: "Hieda", lift: "Cortina 4 top", at: [36.78302, 137.87035] },
  ],
  main: 1402,
  fogSpot: [36.78302, 137.87035],

  view3d: { turn: 134, tilt: 16, wind: { east: 812, south: -599, altitude: 1095, size: 0.5 } },
  pictures: { dark: "assets/dark-a2898bdb29.webp", light: "assets/light-7b3ba464ac.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://www.hgp.co.jp/cortina/ski/",
  // Lengths: surfsnow.jp/guide/htm/r0033gc1.htm. How the cable holds the chairs: skiresort.com.
  lifts: {
    source: "gelandemap", area: 251, page: "https://www.hakubavalley.com/en/weather_en/detail_cortina_en/",
    list: [
      { id: 117, name: "Cortina 1", type: "chair", seats: 2, grip: "fixed", length: 513 },
      { id: 118, name: "Cortina 2", type: "chair", seats: 4, grip: "detachable", length: 1093 },
      { id: 119, name: "Cortina 3", type: "chair", seats: 4, grip: "detachable", length: 800 },
      { id: 120, name: "Cortina 4", type: "chair", seats: 2, grip: "fixed", length: 698 },
      { id: 121, name: "Cortina 5", type: "chair", seats: 2, grip: "fixed", length: 651 },
      { id: 122, name: "Cortina 6", type: "chair", seats: 2, grip: "fixed", length: 724 },
    ],
  },
  station: { source: "jma", id: "48141", archive: "a0396", name: "Hakuba village", word: "village", m: 701 },
  done: { pictures: 100 },
};
