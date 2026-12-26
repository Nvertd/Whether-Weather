// Fetching and caching. Everything here is free and needs no key.
// Forecast and past weather: Open-Meteo, the same for every resort. Readings: the source that the resort's station names.
import { localTime } from "./zones-0a0b4f3398.js";
import { store, getJson } from "./net-c49612705a.js";
import * as jma from "./jma-7a6f6cf9c5.js";
import * as hasuike from "./hasuike-037b333572.js";

const STATIONS = { jma }, SNOW = { hasuike };

const HOURLY = [
  "temperature_2m", "relative_humidity_2m", "dew_point_2m", "apparent_temperature",
  "precipitation", "precipitation_probability", "weather_code", "cloud_cover", "visibility",
  "wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "uv_index",
  "is_day",
];
const PAST_DAYS = 7;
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
const loadFog = ({ at, fogSpot, timezone }, signal) => getJson(`https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: (fogSpot ?? at)[0], longitude: (fogSpot ?? at)[1], cell_selection: "nearest", timezone, past_days: 1, forecast_days: 4, models: FOG_MODELS.join(","),
  hourly: FOG_LEVELS.flatMap((p) => [`cloud_cover_${p}hPa`, `relative_humidity_${p}hPa`, `geopotential_height_${p}hPa`]).join(","),
})}`, signal);

/** Temperature by model, for the altitude of the station, with what the correction needs: see js/temperature.js. Only for a resort that has one. */
const loadAir = ({ at, station, history, timezone }, signal) => (station && history ? getJson(`https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
  latitude: at[0], longitude: at[1], elevation: station.m, cell_selection: "nearest", timezone, past_days: PAST_DAYS, forecast_days: FORECAST_DAYS, wind_speed_unit: "ms", models: "jma_msm,gfs_global",
  hourly: ["temperature_2m", "cloud_cover", "wind_speed_10m", ...LEVELS.flatMap((p) => [`temperature_${p}hPa`, `geopotential_height_${p}hPa`])].join(","),
})}`, signal) : Promise.resolve(null));

/** Last 7 days and next 14, for every band. Falls back to the last saved copy when offline. */
export async function loadForecast(resort, { force = false, signal } = {}) {
  const key = `${resort.id}:forecast6`;
  const saved = store.get(key);
  if (!force && saved && Date.now() - saved.at < FRESH) return { ...saved, stale: false };
  try {
    const maybe = (promise) => promise.catch((error) => { console.warn(error); return null; }); // the rest works without these
    const fog = maybe(loadFog(resort, signal)), air = maybe(loadAir(resort, signal));
    const bands = await getJson(`https://api.open-meteo.com/v1/forecast?${query(resort, {
      hourly: HOURLY.join(","), daily: "sunrise,sunset", past_days: PAST_DAYS, forecast_days: FORECAST_DAYS,
    })}`, signal);
    const fresh = { at: Date.now(), bands, fog: await fog, air: await air };
    signal?.throwIfAborted(); // the parts that may be missing are missing then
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
export async function loadSpread(resort, signal) {
  const key = `${resort.id}:spread`, saved = store.get(key), age = saved ? Date.now() - saved.at : Infinity;
  if (age < 3 * 3600e3) return saved.hours;
  try {
    const { hourly } = await getJson(`https://ensemble-api.open-meteo.com/v1/ensemble?${new URLSearchParams({
      latitude: resort.at[0], longitude: resort.at[1], hourly: "temperature_2m_spread", models: "ecmwf_ifs025_ensemble_mean",
      timezone: resort.timezone, forecast_days: FORECAST_DAYS,
    })}`, signal);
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
export async function loadSeason(resort, signal) {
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
  })}`, signal);
  store.set(key, { end, bands });
  return bands;
}

/** Who measures at the resort's station, as a link. */
export const measuredBy = ({ station }) => STATIONS[station.source].CREDIT;
/** The readings of the resort's station, or null without one. Every source in js/sources/ gives the same: see `readings` in js/sources/jma.js. */
export const loadRecorded = async (resort) => {
  if (!resort.station) return null;
  // A gauge nearer to the slopes may fail on its own. Then only the precipitation is missing: the station's never stands in for it.
  const [all, gauge] = await Promise.all([resort.station, resort.gauge].map((place, i) => place && STATIONS[place.source].readings(resort, i ? "gauge" : "station").catch((error) => { if (!i) throw error; console.warn(error); return null; })));
  return resort.gauge ? { ...all, gauge } : all;
};
/** The snow depth measured nearer to the resort than at its station, with `m`, the altitude, and `link`, the page of the readings. Null for a resort without such a place: `snow` in its file. */
export const snowPlace = ({ snow }) => (snow ? { m: SNOW[snow].PLACE.m, link: SNOW[snow].LINK } : null);
export const loadSnow = async (resort) => (resort.snow ? SNOW[resort.snow].snow() : null);
