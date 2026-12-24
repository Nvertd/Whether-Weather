// Fetching and caching. Everything here is free and needs no key.
// Forecast and past weather: Open-Meteo. Measured snow depth: Japan Meteorological Agency.

const HOURLY = [
  "temperature_2m", "relative_humidity_2m", "dew_point_2m", "apparent_temperature",
  "precipitation", "precipitation_probability", "weather_code", "cloud_cover", "visibility",
  "wind_speed_10m", "wind_gusts_10m", "wind_direction_10m", "uv_index",
  "freezing_level_height", "pressure_msl", "is_day",
];
export const PAST_DAYS = 7;
export const FORECAST_DAYS = 14;
const FRESH = 15 * 60e3;

/** Date and time at the resort, as "2026-12-24T17:05". */
export function localTime(timezone, date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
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

function query(resort, extra) {
  const each = (value) => resort.bands.map(value).join(",");
  return new URLSearchParams({
    latitude: each(() => resort.at[0]), longitude: each(() => resort.at[1]), elevation: each((b) => b.m),
    // One grid cell for all bands. The default picks a cell by elevation, which for the upper
    // bands is another mountain 8 km away with far more snow.
    cell_selection: "nearest", timezone: resort.timezone, ...extra,
  });
}

/** Last 7 days and next 14, for every band. Falls back to the last saved copy when offline. */
export async function loadForecast(resort, { force = false } = {}) {
  const key = `${resort.id}:forecast`;
  const saved = store.get(key);
  if (!force && saved && Date.now() - saved.at < FRESH) return { ...saved, stale: false };
  try {
    const bands = await getJson(`https://api.open-meteo.com/v1/forecast?${query(resort, {
      hourly: HOURLY.join(","), daily: "sunrise,sunset", past_days: PAST_DAYS, forecast_days: FORECAST_DAYS,
    })}`);
    const fresh = { at: Date.now(), bands };
    store.set(key, fresh);
    return { ...fresh, stale: false };
  } catch (error) {
    if (saved) return { ...saved, stale: true };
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

/** The newest measured snow depth near the resort: { depth, new24, time }. */
export async function loadMeasured(resort) {
  if (!resort.station) return null;
  const root = "https://www.jma.go.jp/bosai/amedas/data";
  // The files hold 3 hours each. Right after a new one starts, the depth is still in the one before.
  for (const back of [0, 3]) {
    const t = localTime(resort.timezone, new Date(Date.now() - 12 * 60e3 - back * 3600e3));
    const block = String(Math.floor(+t.slice(11, 13) / 3) * 3).padStart(2, "0");
    let file;
    try { file = await getJson(`${root}/point/${resort.station.id}/${t.slice(0, 10).replaceAll("-", "")}_${block}.json`); }
    catch (error) { if (back) throw error; continue; }
    const good = (pair) => (Array.isArray(pair) && pair[0] != null && pair[1] === 0 ? pair[0] : null);
    const newest = Object.keys(file).sort().reverse().find((k) => good(file[k].snow) != null);
    if (newest) return {
      depth: good(file[newest].snow), new24: good(file[newest].snow24h),
      time: `${newest.slice(8, 10)}:${newest.slice(10, 12)}`,
    };
  }
  return null;
}
