// Fetching and caching. Everything here is free and needs no key.
// Forecast and past weather: Open-Meteo. Measured snow depth: Japan Meteorological Agency.
import { localTime } from "./zones-0a0b4f3398.js";

const HOURLY = [
  "temperature_2m", "relative_humidity_2m", "dew_point_2m", "apparent_temperature",
  "precipitation", "precipitation_probability", "weather_code", "cloud_cover", "visibility",
  "wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "uv_index",
  "is_day",
];
export const PAST_DAYS = 7;
export const FORECAST_DAYS = 14;
const FOG_LEVELS = [950, 925, 900, 875, 850, 825, 800, 775, 750, 700]; // from about 500 m, every 250 m. The Japanese model has only some of them
const FOG_MODELS = ["jma_msm", "gfs_global"]; // the fine Japanese one and the American one
export const LEVELS = [950, 925, 900, 850, 800, 700]; // pressure levels for the temperature between altitudes, from about 500 to 3,000 m
const FRESH = 15 * 60e3;

export function addDays(day, n) {
  const d = new Date(`${day}T00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(`weather:${key}`)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(`weather:${key}`, JSON.stringify(value)); } catch { /* full or blocked: go on without a cache */ } },
};

async function getJson(url) {
  // A plain timer, not an AbortSignal: some previewers pass fetch on with postMessage, which can't copy a signal.
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${new URL(url).host} took too long`)), 20e3); });
  const res = await Promise.race([fetch(url), late]).finally(() => clearTimeout(timer));
  if (!res.ok) throw Object.assign(new Error(`${new URL(url).host} answered ${res.status}`), { status: res.status });
  return res.json();
}

/** Asks once more after a short wait, unless the file is not there. */
const getTwice = (url) => getJson(url).catch(async (error) => {
  if (error.status === 404) throw error;
  await new Promise((done) => setTimeout(done, 1500));
  return getJson(url);
});

function query(resort, extra) {
  const each = (value) => resort.bands.map(value).join(",");
  return new URLSearchParams({
    latitude: each(() => resort.at[0]), longitude: each(() => resort.at[1]), elevation: each((b) => b.m),
    // One grid cell for all bands. The default picks a cell by elevation, which for the upper
    // bands is another mountain 8 km away with far more snow.
    cell_selection: "nearest", timezone: resort.timezone, ...extra,
  });
}

/** Cloud and humidity at several heights from two models, for the chance of fog. */
const loadFog = ({ at, fogSpot, timezone }) => getJson(`https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: (fogSpot ?? at)[0], longitude: (fogSpot ?? at)[1], cell_selection: "nearest", timezone, past_days: 1, forecast_days: 4, models: FOG_MODELS.join(","),
  hourly: FOG_LEVELS.flatMap((p) => [`cloud_cover_${p}hPa`, `relative_humidity_${p}hPa`, `geopotential_height_${p}hPa`]).join(","),
})}`);

/** Temperature by model, for the altitude of the station, with what the correction needs: see js/temperature.js. Only for a resort that has one. */
const loadAir = ({ at, station, history, timezone }) => (station && history ? getJson(`https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: at[0], longitude: at[1], elevation: station.m, cell_selection: "nearest", timezone, past_days: PAST_DAYS, forecast_days: FORECAST_DAYS, wind_speed_unit: "ms", models: "jma_msm,gfs_global",
  hourly: ["temperature_2m", "cloud_cover", "wind_speed_10m", ...LEVELS.flatMap((p) => [`temperature_${p}hPa`, `geopotential_height_${p}hPa`])].join(","),
})}`) : Promise.resolve(null));

/** Last 7 days and next 14, for every band. Falls back to the last saved copy when offline. */
export async function loadForecast(resort, { force = false } = {}) {
  const key = `${resort.id}:forecast6`;
  const saved = store.get(key);
  if (!force && saved && Date.now() - saved.at < FRESH) return { ...saved, stale: false };
  try {
    const maybe = (promise) => promise.catch((error) => { console.warn(error); return null; }); // the rest works without these
    const fog = maybe(loadFog(resort)), air = maybe(loadAir(resort));
    const bands = await getJson(`https://api.open-meteo.com/v1/forecast?${query(resort, {
      hourly: HOURLY.join(","), daily: "sunrise,sunset", past_days: PAST_DAYS, forecast_days: FORECAST_DAYS,
    })}`);
    const fresh = { at: Date.now(), bands, fog: await fog, air: await air };
    store.set(key, fresh);
    return { ...fresh, stale: false };
  } catch (error) {
    if (saved) return { ...saved, stale: true };
    throw error;
  }
}

/**
 * How far apart the 51 runs of the European ensemble are in temperature: { time: standard deviation in °C }.
 * One place and one value, because its grid (about 25 km) is too coarse to tell the altitudes apart.
 * New runs come every 6 hours, so an answer is kept for 3, and used for up to 12 when a new one doesn't load.
 */
export async function loadSpread(resort) {
  const key = `${resort.id}:spread`, saved = store.get(key), age = saved ? Date.now() - saved.at : Infinity;
  if (age < 3 * 3600e3) return saved.hours;
  try {
    const { hourly } = await getJson(`https://ensemble-api.open-meteo.com/v1/ensemble?${new URLSearchParams({
      latitude: resort.at[0], longitude: resort.at[1], hourly: "temperature_2m_spread", models: "ecmwf_ifs025_ensemble_mean",
      timezone: resort.timezone, forecast_days: FORECAST_DAYS,
    })}`);
    const hours = Object.fromEntries(hourly.time.map((time, i) => [time, hourly.temperature_2m_spread[i]]).filter(([, v]) => v != null));
    if (!Object.keys(hours).length) throw new Error("No spread in the answer");
    store.set(key, { at: Date.now(), hours });
    return hours;
  } catch (error) {
    if (age < 12 * 3600e3) return saved.hours;
    throw error;
  }
}

/** Weather from the start of the season up to where the forecast request begins. Null when out of season. */
export async function loadSeason(resort) {
  const today = localTime(resort.timezone).slice(0, 10);
  const year = +today.slice(0, 4);
  const md = today.slice(5);
  if (md > resort.seasonEnd && md < resort.seasonStart) return null;
  const start = `${md >= resort.seasonStart ? year : year - 1}-${resort.seasonStart}`;
  const end = addDays(today, -PAST_DAYS - 1);
  if (end < start) return [];
  const key = `${resort.id}:season`;
  const saved = store.get(key);
  if (saved?.end === end) return saved.bands;
  const bands = await getJson(`https://historical-forecast-api.open-meteo.com/v1/forecast?${query(resort, {
    hourly: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m", start_date: start, end_date: end,
  })}`);
  store.set(key, { end, bands });
  return bands;
}

/**
 * Hourly readings of the station near the resort, from the first hour the page shows up to now:
 * { hours: { "2026-12-24T16:00": reading }, gaps: { time: "lost" or "late" }, latest: { depth, new24, time } }.
 * A gap is "lost" when its file did not load and "late" when the agency has not published it yet.
 * Only values that passed the agency's quality check count. A missing one is null and is never filled in.
 */
export async function loadRecorded(resort) {
  if (!resort.station) return null;
  const root = `https://www.jma.go.jp/bosai/amedas/data/point/${resort.station.id}`;
  const now = Date.now(), hourOf = (ms) => localTime(resort.timezone, new Date(ms));
  const blockOf = (time) => `${time.slice(0, 10).replaceAll("-", "")}_${String(Math.floor(+time.slice(11, 13) / 3) * 3).padStart(2, "0")}`;
  // The files hold 3 hours each. From midnight on the device's clock, and at least 6 hours back.
  const blocks = new Set();
  const dayOf = (ms) => localTime(undefined, new Date(ms)).slice(0, 10), today = dayOf(now);
  for (let back = 0; back <= 24; back++) {
    const time = hourOf(now - back * 3600e3);
    if (back > 6 && dayOf(now - back * 3600e3) !== today) break;
    blocks.add(blockOf(time));
  }
  const key = `${resort.id}:station`;
  const saved = store.get(key) ?? {}, keep = {};
  const open = [blockOf(hourOf(now)), blockOf(hourOf(now - 20 * 60e3))]; // may still get readings
  const gaps = {};
  const files = await Promise.all([...blocks].map(async (block) => {
    try {
      const hours = saved[block] ?? readStation(await getTwice(`${root}/${block}.json`));
      if (!open.includes(block)) keep[block] = hours;
      return hours;
    } catch (error) {
      console.warn(error);
      const [day, hour] = [`${block.slice(0, 4)}-${block.slice(4, 6)}-${block.slice(6, 8)}`, +block.slice(9)];
      for (const h of [hour, hour + 1, hour + 2]) gaps[`${day}T${String(h).padStart(2, "0")}:00`] = error.status === 404 && open.includes(block) ? "late" : "lost";
      return null;
    }
  }));
  if (files.every((f) => !f)) throw new Error("No station readings");
  store.set(key, keep);
  const hours = Object.assign({}, ...files);
  delete hours.newest;
  const newest = Object.keys(hours).filter((t) => hours[t].depth != null).sort().at(-1);
  return { hours, gaps, newest: files.map((f) => f?.newest).filter(Boolean).sort((a, b) => (a.time < b.time ? 1 : -1))[0] ?? null, latest: newest ? { ...hours[newest], time: newest } : null };
}

function readStation(file) {
  const hours = {};
  for (const [k, r] of Object.entries(file)) {
    if (!k.endsWith("0000")) continue; // full hours only
    const good = (name) => (Array.isArray(r[name]) && r[name][0] != null && r[name][1] === 0 ? r[name][0] : null);
    const wind = good("wind"), dir = good("windDirection");
    hours[`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}T${k.slice(8, 10)}:00`] = {
      temp: good("temp"), rh: good("humidity"), mm: good("precipitation1h"), snowCm: good("snow1h"),
      depth: good("snow"), new24: good("snow24h"), sun: good("sun1h"),
      wind: wind == null ? null : wind * 3.6, dir: dir ? (dir * 22.5) % 360 : null, // 16 points, 0 is calm
    };
  }
  // The last reading of all, because they come every 10 minutes.
  const last = Object.keys(file).sort().findLast((k) => file[k].temp?.[1] === 0 && file[k].temp[0] != null);
  if (last) hours.newest = { time: `${last.slice(0, 4)}-${last.slice(4, 6)}-${last.slice(6, 8)}T${last.slice(8, 10)}:${last.slice(10, 12)}`, temp: file[last].temp[0], rh: file[last].humidity?.[1] === 0 ? file[last].humidity[0] : null };
  return hours;
}
