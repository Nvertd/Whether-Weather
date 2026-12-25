// Everything about Kashimayari that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
import words from "./words-282337e3d1.js";

export default {
  words,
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

  /* The 3D mountain, made by tools/model.py from source.json */
  model: "assets/model-0b5b2ec6af.json",
  pictures: { dark: "assets/dark-334cf10a4d.webp", light: "assets/light-a6f4f6c77b.webp" },
  view3d: {
    turn: 131, tilt: 34,
    wind: { east: -197, south: 250, altitude: 1310, size: 0.5 },
  },
  space: {
    square: "53SQA", origin: [36.5995, 137.8292], perDegree: [110971.13, 89476.42],
    edge: [-123, -895, -142, -909, -238, -914, -303, -885, -343, -825, -369, -733, -374, -541, -400, -449, -453, -369, -581, -260, -612, -196, -624, 44, -621, 116, -594, 282, -611, 376, -656, 461, -688, 496, -912, 637, -930, 652, -951, 694, -956, 718, -946, 765, -900, 820, -840, 860, -745, 863, -386, 730, -170, 724, -50, 645, 42, 617, 210, 623, 377, 605, 496, 625, 610, 662, 826, 652, 871, 638, 906, 605, 962, 499, 962, 428, 921, 371, 861, 331, 725, 283, 522, 115, 383, 79, 239, 71, 151, 33, 95, -13, 32, -115, 10, -208, -30, -322, -30, -489, -66, -578, -82, -673, -74, -816, -90, -861],
  },

  report: "https://www.kashimayari.net/snow/",
  cams: "https://www.kashimayari.net/snow/fields/#cams",
  // Lengths and how the cable holds the chairs: skiresort.com, which numbers the lifts in another way. They agree with the map to within 7%.
  lifts: {
    source: "gelandemap", area: 232, page: "https://www.hakubavalley.com/en/weather_en/detail_kashimayari_en/",
    list: [
      { id: 276, name: "Quad 1", type: "chair", seats: 4, grip: "fixed", length: 940 },
      { id: 277, name: "Pair 2", type: "chair", seats: 2, grip: "fixed", length: 350 },
      { id: 279, name: "Pair 5", type: "chair", seats: 2, grip: "fixed", length: 600 },
      { id: 280, name: "Quad 6", type: "chair", seats: 4, grip: "fixed", length: 960 },
      { id: 281, name: "Pair 7", type: "chair", seats: 2, grip: "fixed", length: 280 },
    ],
  },
  station: { source: "jma", id: "48191", name: "Omachi", word: "city", m: 783 },
  done: { view: 100, pictures: 100 },
};
