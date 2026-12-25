// Turns the raw answers into hours and days for each band.
import { splitHour, snowShare, phaseOf, snowLine, zeroLine, snowpack, surface } from "./physics-b8efe361a2.js";

const sum = (list, key) => list.reduce((total, h) => total + (h[key] ?? 0), 0);
const known = (list, key) => list.map((h) => h[key]).filter((v) => v != null);
const most = (list, key) => { const v = known(list, key); return v.length ? Math.max(...v) : null; };
const least = (list, key) => { const v = known(list, key); return v.length ? Math.min(...v) : null; };

function readHours(raw, metres) {
  const h = raw.hourly;
  return h.time.map((time, i) => {
    const at = (key) => h[key]?.[i] ?? null;
    const temp = at("temperature_2m"), rh = at("relative_humidity_2m"), mm = at("precipitation");
    const split = temp == null || rh == null || mm == null
      ? { tw: null, snowMm: null, rainMm: null, snowCm: null } : splitHour(temp, rh, mm, metres);
    return {
      time, temp, rh, mm, ...split,
      phase: split.snowMm == null ? null : phaseOf(split.snowMm, split.rainMm),
      // What would fall in this air, wet or dry.
      kind: split.tw == null ? "snow" : phaseOf(snowShare(split.tw), 1 - snowShare(split.tw)),
      dew: at("dew_point_2m"), feels: at("apparent_temperature"), chance: at("precipitation_probability"),
      code: at("weather_code"), cloud: at("cloud_cover"), visibility: at("visibility"),
      wind: at("wind_speed_10m"), gust: at("wind_gusts_10m"), dir: at("wind_direction_10m"),
      uv: at("uv_index"), day: at("is_day") !== 0,
    };
  });
}

/**
 * The station's reading for one past hour, with the type of precipitation worked out from
 * its own temperature and humidity, because the station only measures the amount of water.
 */
export function recordedHour(reading, metres) {
  if (!reading) return null;
  const { temp, rh, mm, snowCm } = reading;
  const split = temp == null || rh == null || mm == null ? null : splitHour(temp, rh, mm, metres);
  const kind = split ? phaseOf(split.snowMm, split.rainMm) : null;
  // The measured rise of the snow comes first. When the snow didn't rise, its depth comes from the recorded water and temperature.
  const rose = snowCm > 0, phase = rose ? (kind === "rain" || kind === "mix" ? "mix" : "snow") : kind;
  return { ...reading, rose, snowCm: rose ? snowCm : split?.snowCm ?? null, snowMm: split?.snowMm ?? null, rainMm: split?.rainMm ?? null, phase };
}

/**
 * What falls in an hour, or in several, by type: snow in cm of new snow, rain in mm. A centimetre of snow is drawn as
 * high as a millimetre of rain. What falls together is slush, and counts both. The three add up to snowCm + rainMm.
 */
export function parts(x) {
  if (x.parts) return x.parts;
  const snow = x.snowMm ?? 0, rain = x.rainMm ?? 0, cm = x.snowCm ?? 0, both = phaseOf(snow, rain) === "mix" ? Math.min(snow, rain) : 0;
  const wet = snow > 0 ? (cm * both) / snow : 0; // the snow in the slush
  return { snow: cm - wet, mix: wet + both, rain: rain - both };
}
/** Which amounts are worth a number. A trace of the other type isn't. */
export function amounts({ phase, snowCm, rainMm }) {
  if (!phase) return { snow: null, rain: null };
  return { snow: snowCm >= (phase === "rain" ? 0.5 : 0.05) ? snowCm : null, rain: rainMm >= (phase === "snow" ? 0.5 : 0.05) ? rainMm : null };
}
export function allParts(list) {
  const each = list.map(parts);
  return { snow: sum(each, "snow"), mix: sum(each, "mix"), rain: sum(each, "rain") };
}

/**
 * Hours put together in steps of `size`, counted from midnight, in the shape of an hour. Amounts add up. Chance,
 * fog, wind and gusts are the highest in the step, what it feels like and the visibility the lowest.
 */
export function steps(hours, size) {
  const groups = new Map();
  for (const h of hours) {
    const key = h.time.slice(0, 11) + Math.floor(+h.time.slice(11, 13) / size);
    groups.set(key, [...(groups.get(key) ?? []), h]);
  }
  const strongest = (list) => list.reduce((a, b) => ((b?.wind ?? -1) > (a?.wind ?? -1) ? b : a), null);
  return [...groups.values()].map((list) => {
    const lines = known(list, "line"), blow = strongest(list), total = allParts(list);
    const end = (+list.at(-1).time.slice(11, 13) + 1) % 24;
    return {
      time: list[0].time, until: `${String(end).padStart(2, "0")}:00`, day: list.filter((h) => h.day).length * 2 >= list.length,
      parts: total, snowCm: sum(list, "snowCm"),
      snowMm: sum(list, "snowMm"), rainMm: sum(list, "rainMm"), phase: phaseOf(sum(list, "snowMm"), sum(list, "rainMm")), code: daySky(list),
      temp: known(list, "temp").length ? sum(list, "temp") / known(list, "temp").length : null,
      likely: { low: least(list.map((h) => h.likely ?? { low: h.temp }), "low"), high: most(list.map((h) => h.likely ?? { high: h.temp }), "high") },
      feels: least(list, "feels"), chance: most(list, "chance"), fog: most(list, "fog"), visibility: least(list, "visibility"),
      wind: blow?.wind ?? null, dir: blow?.dir ?? null, gust: most(list, "gust"), open: strongest(list.map((h) => h.open)),
      line: lines.length ? lines.reduce((a, b) => a + b, 0) / lines.length : null,
    };
  });
}

/** How a day's precipitation is made up: "snow", "rain", "mix", "snow-rain" or "rain-snow". */
export function dayKind(hours) {
  const phase = phaseOf(sum(hours, "snowMm"), sum(hours, "rainMm"), 0.3);
  if (phase !== "mix") return phase;
  const seen = hours.filter((h) => h.phase);
  const half = Math.ceil(seen.length / 2);
  const first = phaseOf(sum(seen.slice(0, half), "snowMm"), sum(seen.slice(0, half), "rainMm"));
  const last = phaseOf(sum(seen.slice(half), "snowMm"), sum(seen.slice(half), "rainMm"));
  if (first === "snow" && last === "rain") return "snow-rain";
  if (first === "rain" && last === "snow") return "rain-snow";
  return "mix";
}

/** The dry sky of a day, from its daylight hours. */
function daySky(hours) {
  const light = hours.filter((h) => h.day);
  const use = light.length ? light : hours;
  if (use.some((h) => h.code >= 95)) return 95;
  if (use.filter((h) => h.code === 45 || h.code === 48).length > use.length / 2) return 45;
  const cloud = sum(use, "cloud") / use.length;
  return cloud < 20 ? 0 : cloud < 45 ? 1 : cloud < 80 ? 2 : 3;
}

/** What falls after this hour counts for the next day, because skiers find it in the morning. */
export const DAY_ENDS = 18;
export const FOG_AHEAD = 72; // hours: about then the Japanese model ends

/** The two levels around a height, and how far it is from the lower one to the upper one: [a, b, part]. */
function around(levels, metres) {
  const known = levels.filter((l) => Object.values(l).every((v) => v != null)).sort((a, b) => a.m - b.m);
  const over = known.findIndex((l) => l.m >= metres);
  if (over < 1) return null; // only between levels, never beyond them
  const a = known[over - 1], b = known[over];
  return [a, b, (metres - a.m) / (b.m - a.m)];
}
const levelsOf = (hourly, name) => Object.keys(hourly).map((k) => k.match(new RegExp(`^${name}_(\\d+)hPa$`))?.[1]).filter(Boolean);

/**
 * Chance in percent that a height is in cloud, which on a slope is fog: { time: percent }. `raw` holds one or
 * more models. Each gives cloud cover and humidity between its two nearest pressure levels, and those that have
 * the hour count the same. The weights are fitted to 10 days of humidity (98% or more) at seven exposed
 * mountain stations in Japan, December 2026: see "Fog" in the README.
 */
export function fogAt(raw, metres) {
  const h = raw?.hourly, out = {};
  if (!h) return out;
  const sets = {}; // the levels of each model
  for (const key of Object.keys(h)) {
    const [, p, model] = key.match(/^cloud_cover_(\d+)hPa(\w*)$/) ?? [];
    if (p) (sets[model] ??= []).push(["geopotential_height", "cloud_cover", "relative_humidity"].map((name) => h[`${name}_${p}hPa${model}`]));
  }
  h.time.forEach((time, i) => {
    const seen = Object.values(sets).map((levels) => around(levels.map(([m, cloud, rh]) => ({ m: m[i], cloud: cloud[i], rh: rh[i] })), metres)).filter(Boolean);
    if (!seen.length) return;
    const mean = (key) => seen.reduce((total, [a, b, part]) => total + a[key] + (b[key] - a[key]) * part, 0) / seen.length;
    out[time] = 100 / (1 + Math.exp(7.02 - 0.0176 * mean("cloud") - 0.0683 * mean("rh")));
  });
  return out;
}

/**
 * Wind at a height, between the two nearest pressure levels: { time: { wind, dir } }.
 * East-west and north-south parts are mixed on their own, so that 350° and 10° make 0°.
 */
export function windAt(raw, metres) {
  const h = raw?.hourly, out = {};
  if (!h) return out;
  const levels = levelsOf(h, "wind_speed");
  h.time.forEach((time, i) => {
    const near = around(levels.map((p) => ({ m: h[`geopotential_height_${p}hPa`][i], v: h[`wind_speed_${p}hPa`][i], d: h[`wind_direction_${p}hPa`][i] })), metres);
    if (!near) return;
    const [a, b, f] = near;
    const part = (fn) => a.v * fn((a.d * Math.PI) / 180) * (1 - f) + b.v * fn((b.d * Math.PI) / 180) * f;
    const x = part(Math.sin), y = part(Math.cos);
    out[time] = { wind: Math.hypot(x, y), dir: ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360 };
  });
  return out;
}

/** Where about 8 in 10 runs of an ensemble fall around a temperature: 1.28 standard deviations to both sides. Null without a spread. */
export const likely = (temp, spread) => (temp == null || spread == null ? null : { low: temp - 1.28 * spread, high: temp + 1.28 * spread });

/** The snow on the ground at one of the band's hours, and what fell before it. */
export function snowAt({ hours, all, depths, offset }, i) {
  const back = (n) => sum(hours.slice(Math.max(0, i - n + 1), i + 1), "snowCm");
  return { depth: hours[i].depth, new24: back(24), new72: back(72), new7d: back(168), surface: surface(all, depths, offset + i) };
}

/**
 * `forecast` and `season` are lists with one answer per band, in the order of resort.bands.
 * `season` is null when the past weather is missing, and then there is no snowpack.
 */
export function build(resort, forecast, season, now, levels = null, clouds = null, spreads = null) {
  const metres = resort.bands.map((b) => b.m);
  const bands = resort.bands.map((band, n) => {
    const hours = readHours(forecast[n], band.m);
    const past = season?.[n] ? readHours(season[n], band.m) : [];
    const all = [...past, ...hours];
    const depths = season ? snowpack(all) : all.map(() => null);
    hours.forEach((h, i) => { h.depth = depths[past.length + i]; });
    return { ...band, hours, all, depths, offset: past.length };
  });

  const times = bands[0].hours.map((h) => h.time);
  const lines = times.map((_, i) => snowLine(metres, bands.map((b) => b.hours[i].tw)));
  // From the same temperatures as each altitude shows. The free-air freezing level can be hundreds of metres off from them.
  const zeros = times.map((_, i) => zeroLine(metres, bands.map((b) => b.hours[i].temp)));
  const open = resort.exposed ? windAt(levels, resort.exposed.m) : {};
  // The hour nearest to now.
  const ms = (t) => Date.parse(`${t}Z`);
  let nowIndex = times.findIndex((t) => ms(t) > ms(now) - 30 * 60e3);
  if (nowIndex < 0) nowIndex = times.length - 1;

  for (const band of bands) {
    const { hours } = band, fog = fogAt(clouds, band.m);
    hours.forEach((h, i) => {
      h.line = lines[i];
      h.freezing = zeros[i];
      h.open = open[h.time] ?? null; // wind in the open air at the most exposed lift
      h.likely = i >= nowIndex ? likely(h.temp, spreads?.[h.time]) : null; // what has passed has one temperature
      h.fog = i <= nowIndex + FOG_AHEAD ? fog[h.time] ?? null : null;
    });
    band.now = hours[nowIndex];
    band.snow = snowAt(band, nowIndex);
    band.days = [];
    const today = now.slice(0, 10);
    for (const day of [...new Set(times.map((t) => t.slice(0, 10)))]) {
      if (day < today) continue;
      const list = hours.filter((h) => h.time.startsWith(day) && h.temp != null);
      if (!list.length) continue;
      // Today counts from now on: what has passed is not a forecast.
      const left = day === today ? hours.slice(nowIndex).filter((h) => h.time.startsWith(day) && h.temp != null) : list;
      const ahead = left.length ? left : list.slice(-1);
      const end = ms(`${day}T00:00`) + DAY_ENDS * 36e5;
      const falls = hours.filter((h, i) => i >= nowIndex && h.temp != null && ms(h.time) >= end - 24 * 36e5 && ms(h.time) < end);
      const over = !falls.length; // late today, when the rest counts for tomorrow
      band.days.push({
        day, first: hours.indexOf(list[0]), hours: list, over, kind: dayKind(over ? ahead : falls), sky: daySky(ahead), light: ahead.some((h) => h.day),
        snowCm: sum(falls, "snowCm"), rainMm: sum(falls, "rainMm"), parts: allParts(falls),
        // The coldest and warmest that is likely at any hour, or that is forecast when the spread is missing.
        low: least(ahead.map((h) => h.likely ?? { low: h.temp }), "low"), high: most(ahead.map((h) => h.likely ?? { high: h.temp }), "high"),
        chance: most(over ? ahead : falls, "chance"), wind: most(ahead, "wind"), open: most(ahead.map((h) => h.open ?? {}), "wind"),
        depth: list.at(-1).depth,
      });
    }
  }
  const d = forecast[0].daily;
  const sun = Object.fromEntries((d?.time ?? []).map((day, i) => [day, { rise: d.sunrise[i], set: d.sunset[i] }]));
  return { bands, nowIndex, sun, today: now.slice(0, 10), now };
}
