// One entry per resort. Add a resort here and the rest of the app follows.
// Bands run from the lowest to the highest. `at` is the middle of the slopes: the weather
// models have a grid of about 5 km, so one point serves the whole mountain and the
// elevation of each band does the rest. A band's own `at` only places its label on the 3D model,
// and `known` is the name most people use, shown on its band while that is selected.
// A `folded` band is rarely open. In Now it stays closed behind the band below it.
export const RESORTS = [
  {
    id: "happo-one",
    name: "Happo One",
    also: "Hakuba Happo-one 八方尾根", // other names that the search finds
    place: "Hakuba, Nagano, Japan",
    at: [36.7022, 137.8333],
    timezone: "Asia/Tokyo",
    clock: "JST",
    seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
    seasonEnd: "06-30",
    main: 1400, // the lift station at the top of the main run: the page opens on it
    model: "assets/happo-one-a0a8c9aad8.json", // 3D mountain, packed: x east, z south, y altitude times the scale in its extras
    ground: "assets/happo-one-ground-ae01eb59f9.json", // true heights far around the resort, for the shadows on the model
    bands: [
      { m: 760, name: "Happo", lift: "gondola base", at: [36.70183, 137.83702] },
      { m: 1210, name: "Kitaone Kogen", lift: "Kitaone quad", at: [36.71002, 137.81955] },
      { m: 1400, name: "Usagidaira", lift: "gondola top", known: "Usagidaira Terrace (Gondola Top)", at: [36.6975, 137.81584] },
      { m: 1680, name: "Kurobishidaira", lift: "Alpen quad top", at: [36.6983, 137.8064] },
      { m: 1831, name: "Happo-ike Sanso", lift: "Grat quad top", folded: true, at: [36.69697, 137.79927] },
    ],
    // The most exposed lift: the open-air wind is taken at its height. For Happo One this is the top of the
    // Kurobishi 3 lift. The Grat quad goes higher but rarely runs.
    lifts: true, // js/lifts.js reads the live status of this resort
    exposed: { m: 1680, at: [36.69916, 137.80547], name: "Kurobishi lift" },
    report: "https://www.happo-one.jp/en/", // the resort's own snow report
    cams: "https://www.happo-one.jp/en/gelande/livecamera",
    // A Japan Meteorological Agency station: temperature, wind, precipitation and snow depth.
    station: { id: "48141", name: "Hakuba village", m: 701 },
  },
];

// Resorts without data yet. The search page lists them as not available.
export const SOON = [
  { name: "Hakuba Goryu", place: "Hakuba, Nagano, Japan", also: "白馬五竜", at: [36.6631, 137.8333] },
  { name: "Hakuba Iwatake", place: "Hakuba, Nagano, Japan", also: "白馬岩岳", at: [36.7175, 137.8536] },
  { name: "Nozawa Onsen", place: "Nozawaonsen, Nagano, Japan", also: "野沢温泉", at: [36.9083, 138.4819] },
  { name: "Madarao", place: "Iiyama, Nagano, Japan", also: "Madarao Kogen Mountain 斑尾高原", at: [36.8525, 138.2897] },
  { name: "Sapporo Teine", place: "Sapporo, Hokkaido, Japan", also: "札幌 サッポロテイネ", at: [43.0961, 141.2098] },
];
