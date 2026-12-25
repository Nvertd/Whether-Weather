// A resort with nothing but its name, place and altitudes still gets its weather.
import test from "node:test";
import assert from "node:assert/strict";
import { complete, RESORTS } from "../tools/resorts.mjs";
import { build } from "../js/model.js";
import { loadRecorded } from "../js/api.js";
import { about } from "../js/about.js";

const bare = complete({ id: "bare", name: "Bare Peak", place: "Somewhere, Japan", at: [43, 142], main: 900, bands: [{ m: 500, name: "Base" }, { m: 900, name: "Top" }] });

test("without a station the forecast stands alone", async () => {
  assert.equal(await loadRecorded(bare), null);
  const time = Array.from({ length: 48 }, (_, i) => `2026-12-${24 + Math.floor(i / 24)}T${String(i % 24).padStart(2, "0")}:00`);
  const raw = bare.bands.map((b) => ({ hourly: { time, temperature_2m: time.map(() => -b.m / 100), relative_humidity_2m: time.map(() => 90), precipitation: time.map(() => 1) } }));
  const { bands } = build(bare, raw, [], "2026-12-24T17:10");
  assert.deepEqual(bands.map((b) => b.now.temp), [-5, -9]);
  assert.equal(bands[1].days.length, 2);
});
test("the words at the end of the page name only what the resort has", () => {
  const full = about(RESORTS[0]), little = about(bare);
  assert.match(full, /Hakuba village \(701 m\).*from 1,224 m up/s);
  assert.doesNotMatch(little, /undefined|null|Hakuba|YouTube|Sentinel|Agency/);
});
