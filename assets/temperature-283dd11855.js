// The air temperature at any altitude for each hour: the forecast, corrected by how far off it was in past winters and by the
// station's reading. At the station that is the reading itself, and higher up less of it counts. No DOM and no network here.
// The rules, their numbers and the tests behind them: docs/temperature.md. The numbers of a resort: `history` in resorts/<id>/resort.js.
import { LEVELS } from "./api-108c4a29bb.js";

const LAPSE = 0.0065; // °C per metre: how Open-Meteo moves a grid cell's temperature to the altitude it is asked for

/** Value at `x` on the line through the points [x, y]. Beyond the last point it is 0. */
function along(points, x) {
  const n = points.findIndex(([at]) => at >= x);
  if (n < 0) return 0;
  if (n === 0) return points[0][1];
  const [a, from] = points[n - 1], [b, to] = points[n];
  return from + ((to - from) * (x - a)) / (b - a);
}

/** Temperature at a height, from the forecast's pressure levels [[metres, °C], ...], lowest first. Outside them the nearest two go on. */
function inAir(levels, m) {
  const over = levels.findIndex(([z]) => z > m), n = Math.max(1, over < 0 ? levels.length - 1 : over);
  const [a, from] = levels[n - 1], [b, to] = levels[n];
  return from + ((to - from) * (m - a)) / (b - a);
}

/** How much too warm the forecast usually is at the station in an hour like this one, from past winters. Negative is too cold. */
export function usualError(history, { fine, hour, month, cloud, wind }) {
  if (!history.months.includes(month)) return 0; // never measured
  const part = Math.floor(hour / 3);
  if (!fine) return history.later[part];
  const sky = cloud == null ? 1 : cloud < history.cloud[0] ? 0 : cloud < history.cloud[1] ? 1 : 2;
  return history.first[part][sky * 2 + (wind >= history.wind ? 1 : 0)];
}

/** How much of what the station's reading adds counts at an altitude: all of it at the station, `reaches` from `endsAt` up. */
export const reachAt = ({ station, history }, m) => history.reaches + (1 - history.reaches) * Math.max(0, Math.min(1, (history.endsAt - m) / (history.endsAt - station.m)));

/**
 * Null when the resort has no `history` or the forecast by model is missing. Otherwise a list with one entry per hour of `times`
 * (the resort's own time): null, or { at: (metres) => °C, forecast: (metres) => °C before any correction,
 * read: whether the station's reading of this hour is in it, keep: how much the last reading still counts, 0 to 1, rh: that reading's humidity }.
 * `air` is the answer for the station's altitude from loadForecast. `readings` are the station's full hours, and `newest` is its last reading.
 */
export function temperatures(resort, air, times, readings = null, newest = null) {
  const { station, history } = resort, h = air?.hourly;
  if (!station || !history || !h) return null;
  const spot = new Map(h.time.map((time, i) => [time, i])), minutes = (t) => Date.parse(`${t}Z`) / 6e4;
  const nearFrom = (m) => Math.max(0, Math.min(1, (history.endsAt - m) / (history.endsAt - station.m))); // 1 at the station, 0 from `endsAt` up

  const hours = times.map((time) => {
    const i = spot.get(time), of = (key) => h[key]?.[i] ?? null;
    const fine = of("temperature_2m_jma_msm") != null, model = fine ? "jma_msm" : "gfs_global", ground = of(`temperature_2m_${model}`);
    if (ground == null) return null;
    const cell = history.cells[model], there = ground + LAPSE * (station.m - cell); // the model's own number, at its own altitude
    const levels = LEVELS.map((p) => [of(`geopotential_height_${p}hPa_gfs_global`), of(`temperature_${p}hPa_gfs_global`)]).filter(([z, t]) => z != null && t != null).sort((a, b) => a[0] - b[0]);
    const forecast = levels.length < 2 ? (m) => there + LAPSE * (cell - m) : (m) => there + inAir(levels, m) - inAir(levels, cell);
    const off = usualError(history, { fine, hour: +time.slice(11, 13), month: +time.slice(5, 7), cloud: of("cloud_cover_jma_msm"), wind: of("wind_speed_10m_jma_msm") });
    return { forecast, corrected: (m) => forecast(m) - off * nearFrom(m) };
  });

  let last = null; // { i, rest: the reading minus the corrected forecast at the station, rh }
  return hours.map((hour, i) => {
    if (!hour) return null;
    let read = readings?.[times[i]], here = hour.corrected(station.m), fresh = false;
    const away = newest?.temp == null ? Infinity : minutes(newest.time) - minutes(times[i]); // the last reading belongs to the nearest hour
    if (away > -30 && away <= 30) {
      const to = hours[i + Math.sign(away)]?.corrected(station.m);
      read = newest;
      if (to != null) here += (to - here) * (Math.abs(away) / 60);
    }
    if (read?.temp != null) { last = { i, rest: read.temp - here, rh: read.rh }; fresh = true; }
    const keep = last ? along(history.keeps, i - last.i) : 0, rest = last ? last.rest * keep : 0;
    return { forecast: hour.forecast, at: (m) => hour.corrected(m) + rest * reachAt(resort, m), read: fresh, keep, rh: last?.rh ?? null };
  });
}
