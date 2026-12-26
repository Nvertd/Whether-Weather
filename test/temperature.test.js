import test from "node:test";
import assert from "node:assert/strict";
import { temperatures, usualError } from "../js/temperature.js";
import { build } from "../js/model.js";
import { LEVELS } from "../js/api.js";
import { RESORTS } from "../tools/resorts.mjs";

const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const history = {
  cells: { jma_msm: 1300, gfs_global: 1500 }, months: [12], endsAt: 1200, reaches: 1, cloud: [20, 80], wind: 3,
  first: Array.from({ length: 8 }, (_, n) => [n < 3 ? 4 : 1, 3, 2, 1, 1, 0]), later: Array(8).fill(1.5), keeps: [[0, 1], [1, 0.9], [3, 0.7], [6, 0]],
};
const resort = { bands: [{ m: 760 }, { m: 1400 }], station: { m: 700 }, history };
const time = Array.from({ length: 48 }, (_, i) => `2026-12-${25 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`), of = (v) => time.map(() => v);
// The air is 1 °C colder per 100 m up to 3,000 m. The Japanese model ends after 36 hours.
const air = ({ cloud = 0, wind = 1, ground = 5 } = {}) => ({ hourly: {
  time, temperature_2m_jma_msm: time.map((_, i) => (i < 36 ? ground : null)), temperature_2m_gfs_global: of(3), cloud_cover_jma_msm: of(cloud), wind_speed_10m_jma_msm: of(wind),
  ...Object.fromEntries(LEVELS.flatMap((p, n) => [[`geopotential_height_${p}hPa_gfs_global`, of(500 * (n + 1))], [`temperature_${p}hPa_gfs_global`, of(-5 * n)]])),
} });

test("without a reading it is the forecast at that altitude, less its usual error near the station", () => {
  const t = temperatures(resort, air(), time);
  // 5° at 700 m is 1.1° at the cell's own 1,300 m, and from there 1 °C per 100 m
  near(t[1].forecast(1400), 0.1); near(t[1].forecast(700), 7.1);
  near(t[1].at(700), 3.1); near(t[1].at(1400), 0.1); near(t[1].at(950), 4.6 - 2);
  near(t[12].at(700), 6.1); // by day the error is smaller
  near(t[40].forecast(1500), -2.2); near(t[40].at(700), 5.8 - 1.5); // the American model takes over
});
test("a reading counts in full at once, and at every altitude the forecast's difference is added", () => {
  const t = temperatures(resort, air(), time, { "2026-12-25T01:00": { temp: -2, rh: 90 } });
  near(t[1].at(700), -2); near(t[1].at(1400), -2 + (0.1 - 3.1));
  assert.equal(t[1].read, true); assert.equal(t[2].read, false);
  near(t[2].at(700), 3.1 - 5.1 * 0.9); near(t[7].at(700), 3.1); near(t[0].at(700), 3.1);
});
test("less of the reading can reach the upper altitudes", () => {
  const t = temperatures({ ...resort, history: { ...history, reaches: 0.2 } }, air(), time, { "2026-12-25T01:00": { temp: -2 } });
  near(t[1].at(700), -2); near(t[1].at(1400), 0.1 - 5.1 * 0.2); near(t[1].at(950), 2.6 - 5.1 * 0.6);
});
test("the last reading belongs to the nearest hour", () => {
  const t = temperatures(resort, air(), time, { "2026-12-25T01:00": { temp: 0 } }, { time: "2026-12-25T01:40", temp: 1, rh: 80 });
  near(t[2].at(700), 1); near(t[1].at(700), 0); assert.equal(t[2].rh, 80);
});
test("the usual error depends on hour, cloud and wind, and is unknown in other months", () => {
  const at = (more) => usualError(history, { fine: true, hour: 2, month: 12, cloud: 0, wind: 0, ...more });
  assert.deepEqual([at(), at({ wind: 3 }), at({ cloud: 50 }), at({ cloud: 80, wind: 9 }), at({ hour: 9 }), at({ month: 7 }), at({ fine: false })], [4, 3, 2, 0, 1, 0, 1.5]);
});
test("missing parts are left out, never guessed", () => {
  assert.equal(temperatures(resort, null, time), null);
  assert.equal(temperatures({ ...resort, history: undefined }, air(), time), null);
  const bare = air(); for (const p of LEVELS) delete bare.hourly[`temperature_${p}hPa_gfs_global`];
  near(temperatures(resort, bare, time)[1].forecast(700), 5);
  const none = air(); none.hourly.temperature_2m_jma_msm = none.hourly.temperature_2m_gfs_global = of(null);
  assert.equal(temperatures(resort, none, time)[1], null);
});
test("the page's hours take these temperatures, and rain stays rain under warm air", () => {
  const raw = (temp) => ({ hourly: { time, temperature_2m: of(temp), relative_humidity_2m: of(95), apparent_temperature: of(temp - 3), precipitation: of(2) } });
  const flat = air({ cloud: 100, ground: 4 }); for (const p of LEVELS) flat.hourly[`temperature_${p}hPa_gfs_global`] = of(2);
  const view = build(resort, [raw(4), raw(0)], null, "2026-12-25T18:10", null, null, undefined, { hours: { "2026-12-25T17:00": { temp: -2, rh: 96 } } }, flat);
  const [low, high] = view.bands.map((b) => b.hours[17]);
  assert.equal(low.read, true); near(low.temp, -2, 0.2); near(low.feels, low.temp - 3); near(high.temp, -1);
  assert.ok(low.snowMm <= high.snowMm + 1e-9);
  const plain = build(resort, [raw(4), raw(0)], null, "2026-12-25T18:10");
  assert.equal(plain.bands[0].hours[17].temp, 4);
});
test("a resort with a history has all its numbers", () => {
  for (const { station, history: h } of RESORTS.filter((r) => r.history)) {
    assert.ok(station.m < h.endsAt && h.later.length === 8 && h.first.length === 8 && h.first.every((row) => row.length === 6));
    assert.deepEqual(h.keeps[0], [0, 1]);
    assert.ok(h.keeps.every(([n, k], i) => !i || (n > h.keeps[i - 1][0] && k >= 0 && k < 1)));
  }
});
