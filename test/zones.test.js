process.env.TZ = "America/New_York";
import test from "node:test";
import assert from "node:assert/strict";
import { localTime, momentOf, offsetName, sameClock, zoneCode } from "../js/zones.js";
import { build } from "../js/model.js";

const JAPAN = "Asia/Tokyo";
test("a time at the resort becomes the device's, also around a change of the clocks", () => {
  const ms = momentOf(JAPAN, "2026-12-25T09:00");
  assert.equal(new Date(ms).toISOString(), "2026-12-25T00:00:00.000Z");
  assert.equal(localTime(undefined, new Date(ms)), "2026-12-24T19:00");
  assert.equal(new Date(momentOf("America/New_York", "2026-11-01T03:00")).toISOString(), "2026-11-01T08:00:00.000Z");
  assert.equal(new Date(momentOf("America/New_York", "2026-10-31T23:00")).toISOString(), "2026-11-01T03:00:00.000Z");
});
test("zones have their code and distance from UTC", () => {
  const ms = momentOf(JAPAN, "2026-12-25T09:00");
  assert.deepEqual([zoneCode(JAPAN, ms), offsetName(JAPAN, ms)], ["JST", "UTC+9"]);
  assert.deepEqual([zoneCode(undefined, ms), offsetName(undefined, ms)], ["EST", "UTC−5"]);
  assert.equal(offsetName("Asia/Kolkata", ms), "UTC+5:30");
  assert.equal(sameClock(JAPAN, ms), false);
  assert.equal(sameClock("America/Toronto", ms), true);
});
test("days are the device's, and the snow of a day is counted from 18:00 to 18:00 at the resort", () => {
  const time = Array.from({ length: 96 }, (_, i) => new Date(Date.UTC(2026, 11, 24, i)).toISOString().slice(0, 16)), fill = (v) => time.map(() => v);
  const hourly = { time, temperature_2m: fill(-6), relative_humidity_2m: fill(90), dew_point_2m: fill(-7), apparent_temperature: fill(-9), precipitation: time.map((t) => (t >= "2026-12-25T18:00" && t < "2026-12-26T18:00" ? 1 : 0)),
    precipitation_probability: fill(50), weather_code: fill(73), cloud_cover: fill(90), visibility: fill(5000), wind_speed_10m: fill(5), wind_gusts_10m: fill(9), wind_direction_10m: fill(200), uv_index: fill(0), is_day: fill(1) };
  const view = build({ bands: [{ m: 1000 }, { m: 1400 }] }, [{ hourly }, { hourly }], null, "2026-12-25T09:00", null, null, { ms: (t) => momentOf(JAPAN, t), here: (ms) => localTime(undefined, new Date(ms)) });
  const [band] = view.bands, now = band.hours[view.nowIndex];
  assert.deepEqual([view.today, now.time, now.local], ["2026-12-24", "2026-12-24T19:00", "2026-12-25T09:00"]);
  assert.equal(band.days[0].day, "2026-12-24");
  assert.equal(band.days[1].hours[0].time, "2026-12-25T00:00");
  const wet = band.days.filter((d) => d.snowCm > 0);
  assert.deepEqual(wet.map((d) => d.day), ["2026-12-26"]);
  assert.ok(Math.abs(wet[0].snowCm - 24 * band.hours.find((h) => h.snowCm > 0).snowCm) < 0.01);
});
