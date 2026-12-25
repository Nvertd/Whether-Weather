import test from "node:test";
import assert from "node:assert/strict";
import { wetBulb, snowShare, HALF_SNOW_TW, newSnowDensity, phaseOf, snowLine, zeroLine, snowpack, surface, splitHour } from "../js/physics.js";
import { build, snowAt, dayKind, fogAt, recordedHour, windAt } from "../js/model.js";
import { RESORTS } from "../js/resorts.js";

const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
const run = (n, h) => Array.from({ length: n }, () => ({ temp: -5, snowMm: 0, rainMm: 0, snowCm: 0, wind: 5, ...h }));

test("wet bulb matches published sea-level values", () => {
  near(wetBulb(20, 50, 0), 13.8, 0.3);
  near(wetBulb(0, 100, 0), 0, 0.05);
  assert.ok(wetBulb(3, 50, 0) < 0);
});
test("dry air lets it snow above freezing, humid air does not", () => {
  assert.equal(phaseOf(...Object.values(pick(splitHour(3, 45, 2, 760)))), "snow");
  assert.equal(phaseOf(...Object.values(pick(splitHour(3, 98, 2, 760)))), "rain");
  assert.equal(phaseOf(...Object.values(pick(splitHour(1, 97, 2, 760)))), "mix");
  function pick({ snowMm, rainMm }) { return { snowMm, rainMm }; }
});
test("snow share is a half at the threshold and falls with warmth", () => {
  near(snowShare(HALF_SNOW_TW), 0.5, 1e-9);
  assert.ok(snowShare(-2) > 0.99 && snowShare(3) < 0.02);
});
test("colder snow is lighter", () => assert.ok(newSnowDensity(-10) < newSnowDensity(-1)));
test("snow line lies between bands, or outside them", () => {
  near(snowLine([1000, 2000], [HALF_SNOW_TW + 3, HALF_SNOW_TW - 3]), 1500, 1);
  assert.ok(snowLine([1000, 2000], [-5, -10]) < 1000);
  assert.ok(snowLine([1000, 2000], [9, 4]) > 2000);
  assert.equal(snowLine([1000, 2000], [null, 4]), null);
});
test("the pack grows, settles and melts away", () => {
  const storm = run(24, { snowMm: 2 });
  const depths = snowpack([...storm, ...run(240), ...run(480, { temp: 6 })]);
  assert.ok(depths[23] > 40 && depths[23] < 70);
  assert.ok(depths[263] < depths[23] && depths[263] > 10);
  assert.equal(depths.at(-1), 0);
});
test("surface tells powder, ice and wet snow apart", () => {
  const base = run(200, { snowMm: 0.5, snowCm: 0.05 });
  const at = (extra) => { const h = [...base, ...extra]; return surface(h, h.map(() => 80), h.length - 1).key; };
  assert.equal(at(run(24, { snowCm: 1, snowMm: 1 })), "powder");
  assert.equal(at([...run(10, { temp: 4 }), ...run(24, { temp: -6 })]), "icy");
  assert.equal(at([...run(10, { temp: 4 }), ...run(24, { snowCm: 0.4 })]), "crust");
  assert.equal(at(run(5, { temp: 1, rainMm: 1 })), "wet");
  assert.equal(at(run(60, { snowCm: 0 })), "packed");
  assert.equal(surface(base, base.map(() => 0), 10).key, "bare");
});
test("a day can turn from one to the other", () => {
  const snow = { snowMm: 1, rainMm: 0, phase: "snow" }, rain = { snowMm: 0, rainMm: 1, phase: "rain" }, dry = { snowMm: 0, rainMm: 0, phase: null };
  assert.equal(dayKind([snow, snow, dry, rain, rain]), "snow-rain");
  assert.equal(dayKind([rain, rain, snow, snow]), "rain-snow");
  assert.equal(dayKind([dry, dry]), null);
  assert.equal(dayKind([snow, rain, snow, rain]), "mix");
});
test("gaps at the end of the forecast do not become zero degrees", () => {
  const resort = RESORTS[0];
  const time = Array.from({ length: 48 }, (_, i) => `2026-12-${24 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`);
  const fill = (v) => time.map((_, i) => (i < 30 ? v : null));
  const raw = resort.bands.map(() => ({ hourly: { time, temperature_2m: fill(-3), relative_humidity_2m: fill(90), precipitation: fill(1), wind_speed_10m: fill(9) } }));
  const out = build(resort, raw, [], "2026-12-24T17:10");
  assert.equal(out.bands[0].now.time, "2026-12-24T17:00");
  assert.equal(out.bands[0].days[1].high, -3);
  assert.equal(out.bands[0].days[1].hours.length, 6);
  assert.equal(build(resort, raw, null, "2026-12-24T17:10").bands[0].snow.surface, null);
});
test("a recorded hour keeps its values and never invents missing ones", () => {
  const got = recordedHour({ temp: -2, rh: 95, mm: 1.5, snowCm: 2 }, 701);
  assert.equal(got.temp, -2);
  assert.equal(got.mm, 1.5);
  assert.equal(got.snowCm, 2);
  assert.equal(got.phase, "snow");
  assert.equal(recordedHour({ temp: null, rh: 95, mm: 1.5 }, 701).phase, null);
  assert.equal(recordedHour(undefined, 701), null);
});
test("today counts from now on", () => {
  const resort = RESORTS[0];
  const time = Array.from({ length: 24 }, (_, i) => `2026-12-24T${String(i).padStart(2, "0")}:00`);
  const raw = resort.bands.map(() => ({ hourly: { time, temperature_2m: time.map((_, i) => -i), relative_humidity_2m: time.map(() => 90), precipitation: time.map((_, i) => (i < 12 ? 5 : 0)) } }));
  const [today] = build(resort, raw, [], "2026-12-24T17:10").bands[0].days;
  assert.equal(today.snowCm, 0);
  assert.equal(today.high, -17);
  assert.equal(today.hours.length, 24);
});
test("wind at a height mixes the levels around it, and is left out beyond them", () => {
  const raw = { hourly: { time: ["a", "b"],
    wind_speed_850hPa: [10, 10], wind_direction_850hPa: [350, 0], geopotential_height_850hPa: [1500, 1900],
    wind_speed_800hPa: [10, 20], wind_direction_800hPa: [10, 0], geopotential_height_800hPa: [2000, 2300] } };
  const got = windAt(raw, 1750);
  near(((got.a.dir + 180) % 360) - 180, 0, 0.01);
  near(got.a.wind, 10, 0.2);
  assert.equal(got.b, undefined);
  assert.deepEqual(windAt(null, 1750), {});
});

test("fog follows cloud and humidity between the levels, and uses the models that have the hour", () => {
  const model = (name, cloud, rh) => ({ [`cloud_cover_925hPa_${name}`]: cloud, [`relative_humidity_925hPa_${name}`]: rh, [`geopotential_height_925hPa_${name}`]: cloud.map(() => 800),
    [`cloud_cover_850hPa_${name}`]: cloud, [`relative_humidity_850hPa_${name}`]: rh, [`geopotential_height_850hPa_${name}`]: cloud.map(() => 1400) });
  const raw = { hourly: { time: ["wet", "dry", "one", "none"], ...model("a", [100, 0, 100, null], [100, 40, 100, null]), ...model("b", [100, 0, null, null], [100, 40, null, null]) } };
  const got = fogAt(raw, 1100);
  assert.ok(got.wet > 80 && got.dry < 5);
  near(got.one, got.wet, 0.001);
  assert.equal(got.none, undefined);
  assert.deepEqual(fogAt(raw, 700), {});
  assert.deepEqual(fogAt(null, 1100), {});
});
test("the 0 degree line always parts the altitudes above freezing from those below", () => {
  assert.equal(zeroLine([1000, 2000], [3, -1]), 1750);
  assert.ok(zeroLine([1000, 2000], [-1, -4]) < 1000);
  assert.ok(zeroLine([1000, 2000], [6, 2]) > 2000);
  const resort = RESORTS[0], temps = [2, -1, -2, -4, -5];
  const raw = temps.map((t) => ({ hourly: { time: ["2026-12-24T17:00"], temperature_2m: [t], relative_humidity_2m: [90], precipitation: [0], freezing_level_height: [1400] } }));
  const { freezing } = build(resort, raw, [], "2026-12-24T17:10").bands[0].now;
  assert.ok(freezing > 760 && freezing < 1210);
});
test("the snow on the ground can be read at any hour, with what fell before it", () => {
  const all = Array.from({ length: 60 }, (_, i) => ({ temp: -8, tw: -9, rainMm: 0, snowCm: i >= 20 ? 1 : 0 })), depths = all.map((_, i) => 50 + i);
  const band = { all, depths, offset: 10, hours: all.slice(10).map((h, i) => ({ ...h, depth: depths[i + 10] })) };
  const { depth, new24, new72 } = snowAt(band, 40);
  assert.deepEqual([depth, new24, new72], [100, 24, 31]);
  assert.equal(snowAt(band, 5).new24, 0);
});

test("the reason for the surface is true in every case", () => {
  const cold = (n, more) => Array.from({ length: n }, () => ({ temp: -6, snowCm: 0, rainMm: 0, wind: 5, ...more }));
  const at = (list, depth = () => 80) => surface(list, list.map((_, i) => depth(i)), list.length - 1);
  const thaw = [...cold(100), ...cold(3, { temp: 4 })];
  assert.equal(at([...thaw, ...cold(10)]).label, "Hard or icy");
  assert.equal(at([...thaw, ...cold(10, { temp: 0 })]).label, "Damp snow"); // it never froze
  assert.equal(at([...thaw, ...cold(10), ...cold(3, { temp: 0 })]).label, "Hard or icy"); // it froze before
  assert.equal(at([...thaw, ...cold(10, { snowCm: 1 })]).label, "New snow on a hard layer");
  assert.equal(at([...thaw, ...cold(10, { snowCm: 1, temp: 0 })]).label, "New snow on damp snow");
  assert.equal(at([...thaw, ...cold(10, { snowCm: 1 })], (i) => (i > 102 ? 10 : 0)).label, "Soft new snow, thin cover"); // the warm hours came before the snow
  assert.equal(at([...cold(100), ...cold(20, { snowCm: 1, temp: -0.5 })]).label, "Deep new snow");
  assert.equal(at([...cold(100), ...cold(20, { snowCm: 1 })]).label, "Powder");
  assert.equal(at([...cold(80, { snowCm: 1 }), ...cold(1, { temp: 4 }), ...cold(20, { snowCm: 1 })]).cm, 20); // what thawed doesn't count
});
