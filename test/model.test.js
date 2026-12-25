import test from "node:test";
import assert from "node:assert/strict";
import { build, likely, steps, parts, amounts, mainType, recordedHour } from "../js/model.js";

test("the likely range lies around the forecast, and needs both numbers", () => {
  assert.deepEqual(likely(-3, 0), { low: -3, high: -3 });
  assert.ok(Math.abs(likely(-3, 2).low + 5.56) < 1e-9 && Math.abs(likely(-3, 2).high + 0.44) < 1e-9);
  assert.equal(likely(-3, null), null);
  assert.equal(likely(null, 2), null);
});
test("hours that have passed get no range, and a day without one keeps its forecast", () => {
  const time = ["2026-12-24", "2026-12-25"].flatMap((day) => Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, "0")}:00`));
  const all = (v) => time.map(() => v);
  const raw = { hourly: { time, temperature_2m: time.map((_, i) => 0 - (i % 24) / 4), relative_humidity_2m: all(80), precipitation: all(0), weather_code: all(0), cloud_cover: all(0), is_day: all(1) } };
  const spreads = Object.fromEntries(time.slice(0, 24).map((t) => [t, 1]));
  const view = build({ bands: [{ m: 1400 }] }, [raw], null, "2026-12-24T12:00", null, spreads), [{ hours, days }] = view.bands;
  assert.equal(hours[11].likely, null);
  assert.ok(hours[12].likely);
  assert.ok(Math.abs(days[0].high - (-3 + 1.28)) < 1e-9);
  assert.ok(Math.abs(days[0].low - (-5.75 - 1.28)) < 1e-9);
  assert.equal(days[1].high, 0);
});
test("steps add up amounts by type and keep the extremes", () => {
  const hour = (h, more) => ({ time: `2026-12-28T${String(h).padStart(2, "0")}:00`, temp: 0, snowMm: 0, rainMm: 0, snowCm: 0, chance: 0, wind: 5, dir: 0, gust: 5, day: h > 6, code: 3, cloud: 100, ...more });
  const list = Array.from({ length: 24 }, (_, h) => hour(h));
  list[1] = hour(1, { snowMm: 2, snowCm: 2.4, chance: 80, wind: 30, dir: 270, likely: { low: -4, high: 1 } });
  list[2] = hour(2, { snowMm: 1, rainMm: 1, snowCm: 0.8, chance: 60 });
  list[3] = hour(3, { rainMm: 3, chance: 70 });
  const six = steps(list, 6);
  assert.deepEqual(six.map((s) => [s.time.slice(11), s.until]), [["00:00", "06:00"], ["06:00", "12:00"], ["12:00", "18:00"], ["18:00", "00:00"]]);
  assert.deepEqual(six[0].parts, { snow: 2.4, mix: 1.8, rain: 3 });
  assert.deepEqual([+six[0].snowCm.toFixed(1), six[0].chance, six[0].wind, six[0].dir, six[0].likely.low, six[0].likely.high], [3.2, 80, 30, 270, -4, 1]);
  assert.equal(six[1].phase, null);
  assert.equal(steps(list, 12).length, 2);
});
test("snow counts in cm and rain in mm, and a trace of the other gets no number", () => {
  assert.deepEqual(parts({ snowMm: 2, rainMm: 1, snowCm: 3 }), { snow: 1.5, mix: 2.5, rain: 0 });
  assert.deepEqual(amounts({ phase: "snow", snowCm: 3, rainMm: 0.2 }), { snow: 3, rain: null });
  assert.deepEqual(amounts({ phase: "mix", snowCm: 0.4, rainMm: 0.2 }), { snow: 0.4, rain: 0.2 });
  assert.deepEqual(amounts({ phase: null, snowCm: 0.04, rainMm: 0.03 }), { snow: null, rain: null });
});
test("a recorded rise of the snow wins over the depth from recorded water", () => {
  const cold = { temp: -5, rh: 90, wind: 1 };
  assert.equal(recordedHour({ ...cold, mm: 1, snowCm: 2 }, 700).snowCm, 2);
  assert.ok(Math.abs(recordedHour({ ...cold, mm: 1, snowCm: 0 }, 700).snowCm - 1.32) < 0.05);
  assert.deepEqual([recordedHour({ ...cold, mm: 0, snowCm: 1 }, 700).phase, recordedHour({ ...cold, mm: 0, snowCm: 0 }, 700).phase], ["snow", null]);
});
test("a day counts what falls from 6 pm the evening before", () => {
  const time = ["2026-12-24", "2026-12-25"].flatMap((day) => Array.from({ length: 24 }, (_, h) => `${day}T${String(h).padStart(2, "0")}:00`));
  const all = (v) => time.map(() => v), wet = all(0);
  for (const [i, mm] of [[10, 8], [13, 1], [19, 2], [30, 4], [42, 16]]) wet[i] = mm; // 10 and 13 h, 19 h, then 6 h and 18 h of the next day
  const raw = { hourly: { time, temperature_2m: all(-10), relative_humidity_2m: all(80), precipitation: wet, weather_code: all(3), cloud_cover: all(100), is_day: all(1) } };
  const at = (now) => build({ bands: [{ m: 1400 }] }, [raw], null, now).bands[0].days, per = at("2026-12-24T12:00")[0].snowCm / 9; // from 1 mm. Today counts what fell already too
  assert.ok(Math.abs(at("2026-12-24T12:00")[1].snowCm / per - 6) < 0.01);
  const late = at("2026-12-24T18:40");
  assert.ok(Math.abs(late[0].snowCm / per - 9) < 0.01);
  assert.ok(Math.abs(late[0].gone.snow - late[0].parts.snow) < 0.01); // all of it has fallen
  assert.ok(Math.abs(at("2026-12-24T12:00")[0].gone.snow / late[0].parts.snow - 8 / 9) < 0.01);
  assert.ok(Math.abs(late[1].snowCm / per - 6) < 0.01);
});

test("a bar's number belongs to the type that makes up most of it", () => {
  assert.equal(mainType({ phase: null, snowCm: 0, rainMm: 0 }), null);
  assert.deepEqual(mainType({ phase: "snow", snowMm: 3, rainMm: 0.2, snowCm: 4 }), { kind: "snow", amount: 4 });
  assert.deepEqual(mainType({ phase: "rain", snowMm: 0.1, rainMm: 5, snowCm: 0.1 }), { kind: "rain", amount: 5 });
  assert.deepEqual(mainType({ phase: "mix", snowMm: 1, rainMm: 1.2, snowCm: 0.9 }), { kind: "mix", amount: 2 });
});

test("the lowest altitude follows the station, less with time and height, and rain stays rain under warm air", () => {
  const time = Array.from({ length: 48 }, (_, i) => `2026-12-${25 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`), of = (v) => time.map(() => v);
  const raw = (temp, mm) => ({ hourly: { time, temperature_2m: of(temp), relative_humidity_2m: of(91), precipitation: of(mm) } });
  const resort = { bands: [{ m: 760 }, { m: 1210 }, { m: 1400 }], station: { m: 701 } };
  const view = (readings, mm = 0.1) => build(resort, [raw(6.3, mm), raw(3.4, mm), raw(2.2, mm)], null, "2026-12-25T18:10", null, null, undefined, readings && { hours: readings }).bands.map((b) => b.hours);
  const plain = view(null), moved = view({ "2026-12-25T17:00": { temp: 0.6, rh: 96 } });
  assert.deepEqual(plain.map((h) => h[17].temp), [6.3, 3.4, 2.2]);
  assert.ok(Math.abs(moved[0][17].temp - 0.2) < 0.05); // the reading, 59 m higher up
  assert.equal(moved[0][17].model, 6.3);
  assert.ok(moved[1][17].temp < 3.4 && moved[1][17].temp > 1);
  assert.equal(moved[2][17].temp, 2.2);
  assert.ok(moved[0][18].temp > moved[0][17].temp && moved[0][40].temp > 3 && moved[0][40].temp < 5);
  assert.equal(moved[0][16].temp, 6.3); // before the first reading
  assert.ok(moved[0][17].snowMm <= moved[1][17].snowMm + 1e-9 && moved[1][17].snowMm <= moved[2][17].snowMm + 1e-9);
  // Snow and rain cool the air on their way down, so nothing above is warmer than the base then.
  const wet = view({ "2026-12-25T17:00": { temp: 0.6, rh: 96 } }, 2), below = view({ "2026-12-25T17:00": { temp: -3, rh: 96 } }, 2);
  assert.ok(wet[1][17].temp === wet[0][17].temp && wet[2][17].temp === wet[0][17].temp && wet[2][17].capped && wet[2][17].snowMm > 1);
  assert.equal(below[2][17].temp, 0);
  assert.equal(wet[2][16].temp, 2.2); // no reading yet
});
