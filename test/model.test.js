import test from "node:test";
import assert from "node:assert/strict";
import { build, likely } from "../js/model.js";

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
  const view = build({ bands: [{ m: 1400 }] }, [raw], null, "2026-12-24T12:00", null, null, spreads), [{ hours, days }] = view.bands;
  assert.equal(hours[11].likely, null);
  assert.ok(hours[12].likely);
  assert.ok(Math.abs(days[0].high - (-3 + 1.28)) < 1e-9);
  assert.ok(Math.abs(days[0].low - (-5.75 - 1.28)) < 1e-9);
  assert.equal(days[1].high, 0);
});
