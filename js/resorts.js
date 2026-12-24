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
    main: 1400, // the lift station at the top of the main run: the page opens on it
    bands: [
      { m: 760, name: "Happo", lift: "gondola base" },
      { m: 1210, name: "Kitaone Kogen", lift: "Kitaone quad" },
      { m: 1400, name: "Usagidaira", lift: "gondola top" },
      { m: 1680, name: "Kurobishidaira", lift: "Alpen quad top" },
      { m: 1831, name: "Happo-ike Sanso", lift: "Grat quad top" },
    ],
    report: "https://www.happo-one.jp/en/", // the resort's own snow report
    // A Japan Meteorological Agency station: temperature, wind, precipitation and snow depth.
    station: { id: "48141", name: "Hakuba village", m: 701 },
  },
];
