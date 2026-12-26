// Turns the raw answers into hours and days for each band.
import { FORECAST_DAYS } from "./api-1351289f89.js";
import { temperatures } from "./temperature-4ea5f797fa.js";
import { splitHour, dewPoint, newSnowDensity, snowShare, phaseOf, snowLine, zeroLine, snowpack, surface } from "./physics-7e208dedc1.js";

const sum = (list, key) => list.reduce((total, h) => total + (h[key] ?? 0), 0);
const known = (list, key) => list.map((h) => h[key]).filter((v) => v != null);
const most = (list, key) => { const v = known(list, key); return v.length ? Math.max(...v) : null; };
const least = (list, key) => { const v = known(list, key); return v.length ? Math.min(...v) : null; };

/** `temps` comes from js/temperature.js, and `near` tells how close the altitude is to the station's, 1 to 0. Without them the forecast stays as it is. */
function readHours(raw, metres, temps = null, near = 0) {
  const h = raw.hourly;
  return h.time.map((time, i) => {
    const at = (key) => h[key]?.[i] ?? null, own = temps?.[i], plain = at("temperature_2m"), model = own ? own.forecast(metres) : plain;
    const temp = own ? own.at(metres) : plain, shift = temp == null || plain == null ? 0 : temp - plain, plus = (v) => (v == null ? null : v + shift);
    // Near the station its humidity counts too, as long as its reading does.
    const damp = at("relative_humidity_2m"), rh = own?.rh == null || damp == null ? damp : damp + (own.rh - damp) * own.keep * near, mm = at("precipitation");
    const split = temp == null || rh == null || mm == null
      ? { tw: null, snowMm: null, rainMm: null, snowCm: null } : splitHour(temp, rh, mm, metres);
    return {
      time, temp, rh, mm, ...split, model, moved: Boolean(shift), read: Boolean(own?.read), share: split.tw == null ? null : snowShare(split.tw),
      phase: split.snowMm == null ? null : phaseOf(split.snowMm, split.rainMm),
      // What would fall in this air, wet or dry.
      kind: split.tw == null ? "snow" : phaseOf(snowShare(split.tw), 1 - snowShare(split.tw)),
      dew: shift && rh != null ? dewPoint(temp, rh) : at("dew_point_2m"), feels: plus(at("apparent_temperature")), chance: at("precipitation_probability"),
      code: at("weather_code"), cloud: at("cloud_cover"), visibility: at("visibility"),
      wind: at("wind_speed_10m"), gust: at("wind_gusts_10m"), dir: at("wind_direction_10m"),
      uv: at("uv_index"), day: at("is_day") !== 0,
    };
  });
}

/** Under a warmer layer, cold air near the ground doesn't turn rain back into snow. So a moved hour has no more snow in it than the altitude above. */
function keepMelted(bands) {
  for (let n = bands.length - 2; n >= 0; n--) bands[n].forEach((h, i) => {
    const over = bands[n + 1][i];
    if (!h.moved || h.tw == null || over.tw == null || h.snowMm == null) return;
    const share = Math.min(h.share, over.share);
    if (share === h.share) return;
    h.share = share;
    h.snowMm = h.mm * share; h.rainMm = h.mm - h.snowMm; h.snowCm = (h.snowMm / newSnowDensity(h.temp)) * 100;
    h.phase = phaseOf(h.snowMm, h.rainMm); h.kind = phaseOf(share, 1 - share);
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
 * The same with a gauge nearer to the slopes, for rain only: wind carries much of the snow past a gauge. `air` ({ temp, rh }) tells what falls there. When that is rain, the
 * amount is the gauge's (`gauged` is its reading, `at` its altitude). Snow, slush, and hours that the gauge misses stay the station's.
 */
export function gaugedHour(reading, metres, gauged, at, air) {
  const wet = gauged?.mm == null || air?.temp == null || air.rh == null ? null : splitHour(air.temp, air.rh, 1, at);
  if (!wet || phaseOf(wet.snowMm, wet.rainMm) !== "rain") return recordedHour(reading, metres);
  const { rose, snowCm, snowMm, rainMm, phase, mm } = recordedHour({ temp: air.temp, rh: air.rh, mm: gauged.mm, snowCm: null }, at);
  return { ...reading, rose, snowCm, snowMm, rainMm, phase, mm, gauged: true };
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
/** The water in mm that falls as slush: rain and snow together, in equal shares. */
const slushMm = (x) => x.slushMm ?? (phaseOf(x.snowMm ?? 0, x.rainMm ?? 0) === "mix" ? 2 * Math.min(x.snowMm, x.rainMm) : 0);
/** The type that makes up most of what falls, with its amount: new snow in cm, slush and rain in mm. Null when it is dry. */
export function mainType(x) {
  if (!x.phase) return null;
  const p = parts(x), kind = ["mix", "rain"].reduce((a, b) => (p[b] > p[a] ? b : a), "snow");
  return { kind, amount: kind === "snow" ? x.snowCm : kind === "rain" ? x.rainMm : slushMm(x) };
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
      span: size, time: list[0].time, until: `${String(end).padStart(2, "0")}${list[0].time.slice(13)}`, ms: list[0].ms, day: list.filter((h) => h.day).length * 2 >= list.length,
      parts: total, slushMm: sum(list.map((h) => ({ mm: slushMm(h) })), "mm"), snowCm: sum(list, "snowCm"),
      snowMm: sum(list, "snowMm"), rainMm: sum(list, "rainMm"), phase: phaseOf(sum(list, "snowMm"), sum(list, "rainMm")), code: daySky(list),
      temp: known(list, "temp").length ? sum(list, "temp") / known(list, "temp").length : null,
      likely: { low: least(list.map((h) => h.likely ?? { low: h.temp }), "low"), high: most(list.map((h) => h.likely ?? { high: h.temp }), "high") },
      feels: least(list, "feels"), chance: most(list, "chance"), fog: most(list, "fog"), visibility: least(list, "visibility"),
      wind: blow?.wind ?? null, dir: blow?.dir ?? null, gust: most(list, "gust"),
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
const FOG_AHEAD = 72; // hours: about then the Japanese model ends

/** The two levels around a height, and how far it is from the lower one to the upper one: [a, b, part]. */
function around(levels, metres) {
  const known = levels.filter((l) => Object.values(l).every((v) => v != null)).sort((a, b) => a.m - b.m);
  const over = known.findIndex((l) => l.m >= metres);
  if (over < 1) return null; // only between levels, never beyond them
  const a = known[over - 1], b = known[over];
  return [a, b, (metres - a.m) / (b.m - a.m)];
}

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
 * `now` and the answers are in the resort's time. `zone` turns that into moments (`ms`) and those into the device's time
 * (`here`). `measured` is the answer of loadRecorded, and `air` the forecast by model for the temperatures (js/temperature.js). Each hour gets its `ms`, its device `time`, and its `local` time at the resort. Days are the device's.
 */
export function build(resort, forecast, season, now, clouds = null, spreads = null, zone = undefined, measured = null, air = null) {
  zone ??= { ms: (time) => Date.parse(`${time}Z`), here: (ms) => new Date(ms).toISOString().slice(0, 16) };
  const metres = resort.bands.map((b) => b.m);
  const temps = temperatures(resort, air, forecast[0].hourly.time, measured?.hours, measured?.newest);
  const near = (m) => Math.max(0, Math.min(1, (resort.history.endsAt - m) / (resort.history.endsAt - resort.station.m)));
  const read = resort.bands.map((band, n) => readHours(forecast[n], band.m, temps, temps ? near(band.m) : 0));
  if (temps) keepMelted(read);
  const bands = resort.bands.map((band, n) => {
    const hours = read[n];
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
  // The hour nearest to now.
  const ms = (t) => Date.parse(`${t}Z`);
  let nowIndex = times.findIndex((t) => ms(t) > ms(now) - 30 * 60e3);
  if (nowIndex < 0) nowIndex = times.length - 1;

  const today = zone.here(zone.ms(now)).slice(0, 10), moments = times.map(zone.ms), here = moments.map(zone.here);
  for (const band of bands) {
    const { hours } = band, fog = fogAt(clouds, band.m);
    hours.forEach((h, i) => {
      h.line = lines[i];
      h.freezing = zeros[i];
      h.likely = i >= nowIndex ? likely(h.temp, spreads?.[h.time]) : null; // what has passed has one temperature
      h.fog = i <= nowIndex + FOG_AHEAD ? fog[h.time] ?? null : null;
      Object.assign(h, { local: h.time, ms: moments[i], time: here[i] });
    });
    band.now = hours[nowIndex];
    band.snow = snowAt(band, nowIndex);
    band.days = [];
    for (const day of [...new Set(here.map((t) => t.slice(0, 10)))]) {
      if (day < today || band.days.length === FORECAST_DAYS) continue;
      const list = hours.filter((h) => h.time.startsWith(day) && h.temp != null);
      if (!list.length) continue;
      // Today counts from now on: what has passed is not a forecast.
      const left = day === today ? hours.slice(nowIndex).filter((h) => h.time.startsWith(day) && h.temp != null) : list;
      const ahead = left.length ? left : list.slice(-1);
      const end = ms(`${day}T00:00`) + DAY_ENDS * 36e5; // the day of skiing, so on the resort's clock
      const falls = hours.filter((h) => h.temp != null && ms(h.local) >= end - 24 * 36e5 && ms(h.local) < end); // for today also what fell already, estimated like the snow of the last 24 hours
      const next = falls.filter((h) => hours.indexOf(h) >= nowIndex), total = allParts(falls);
      band.days.push({
        day, first: hours.indexOf(list[0]), hours: list, kind: dayKind(next.length ? next : ahead), wet: total.snow + total.mix + total.rain >= 0.1, sky: daySky(ahead), light: ahead.some((h) => h.day),
        snowCm: sum(falls, "snowCm"), rainMm: sum(falls, "rainMm"), parts: total, gone: allParts(falls.filter((h) => !next.includes(h))),
        // The coldest and warmest that is likely at any hour, or that is forecast when the spread is missing.
        low: least(ahead.map((h) => h.likely ?? { low: h.temp }), "low"), high: most(ahead.map((h) => h.likely ?? { high: h.temp }), "high"),
        chance: most(next.length ? next : ahead, "chance"), wind: most(ahead, "wind"),
        depth: list.at(-1).depth,
      });
    }
  }
  const d = forecast[0].daily;
  const sun = Object.fromEntries((d?.time ?? []).map((day, i) => [day, { rise: d.sunrise[i], set: d.sunset[i] }]));
  return { bands, nowIndex, sun, today, now: zone.here(zone.ms(now)), local: now };
}
