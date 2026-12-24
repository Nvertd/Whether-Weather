// One entry per resort. Add a resort here and the rest of the app follows.
// Bands run from the lowest to the highest. `at` is the middle of the slopes: the weather
// models have a grid of about 5 km, so one point serves the whole mountain and the
// elevation of each band does the rest.
export const RESORTS = [
  {
    id: "happo-one",
    name: "Happo One",
    place: "Hakuba, Nagano, Japan",
    at: [36.7022, 137.8333],
    timezone: "Asia/Tokyo",
    clock: "JST",
    seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
    seasonEnd: "06-30",
    bands: [
      { m: 760, name: "Gondola base" },
      { m: 1100, name: "Lower slopes" },
      { m: 1400, name: "Usagidaira" },
      { m: 1680, name: "Kurobishidaira" },
      { m: 1831, name: "Top lift" },
    ],
    report: "https://www.happo-one.jp/en/", // the resort's own snow report
    // A Japan Meteorological Agency station that measures snow depth.
    station: { id: "48141", name: "Hakuba village", m: 701 },
  },
];
