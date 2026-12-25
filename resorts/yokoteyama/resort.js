// Everything about Yokoteyama that no other resort shares. docs/new-resort.md tells what each entry is, resorts/happo-one/resort.js shows them all, and
// `node tools/checklist.mjs` lists what is still missing here.
export default {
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

  pictures: { dark: "resorts/yokoteyama/dark.webp", light: "resorts/yokoteyama/light.webp" }, // of the shared mountain, with the areas of the others gray
  report: "https://yokoteyama2307.com/",
  cams: "https://yokoteyama2307.com/live_camera/",
  station: { source: "jma", id: "42121", name: "Kusatsu", word: "town", m: 1224 }, // the nearest with rain, snow, wind and temperature, on the other side of the ridge
  done: { pictures: 95 },
};
