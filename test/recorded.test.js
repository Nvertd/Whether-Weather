process.env.TZ = "Asia/Tokyo"; // the files that are asked for depend on the device's day
import test from "node:test";
import assert from "node:assert/strict";
import { loadRecorded } from "../js/api.js";
import { gaugedHour } from "../js/model.js";
import { RESORTS } from "../tools/resorts.mjs";

/** Runs with a clock at 18:10 in Japan and an agency that answers each file with `answer(hour)`. */
async function at1810(answer) {
  const { fetch, Date: Real } = globalThis, now = Real.parse("2026-12-24T09:10:00Z"), asked = [];
  globalThis.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
  globalThis.fetch = async (url) => { const hour = +url.match(/_(\d\d)\.json/)[1]; asked.push(hour); return answer(hour, asked.filter((h) => h === hour).length); };
  try { return { ...(await loadRecorded(RESORTS[0])), asked }; } finally { Object.assign(globalThis, { fetch, Date: Real }); }
}
const file = (hour) => new Response(JSON.stringify(Object.fromEntries([0, 1, 2].filter((h) => hour + h <= 18).map((h) =>
  [`20261224${String(hour + h).padStart(2, "0")}0000`, { temp: [1.5, 0], precipitation1h: [0, hour + h === 10 ? 4 : 0] }]))));

test("a file that fails once is asked for again", async () => {
  const { hours, gaps, asked } = await at1810((hour, time) => (hour === 12 && time === 1 ? new Response("", { status: 503 }) : file(hour)));
  assert.equal(Object.keys(hours).length, 19);
  assert.deepEqual(gaps, {});
  assert.equal(asked.filter((h) => h === 12).length, 2);
});
test("an hour that didn't load, one that isn't out yet and one without a valid value are told apart", async () => {
  const { hours, gaps } = await at1810((hour) => (hour === 12 ? new Response("", { status: 503 }) : hour === 18 ? new Response("", { status: 404 }) : file(hour)));
  assert.equal(gaps["2026-12-24T13:00"], "lost");
  assert.equal(gaps["2026-12-24T18:00"], "late");
  assert.equal(hours["2026-12-24T10:00"].mm, null);
  assert.equal(hours["2026-12-24T11:00"].mm, 0);
});

test("a gauge on the slopes gives the rain, and the station the snow and the rest", async () => {
  const { fetch } = globalThis, teine = RESORTS.find((r) => r.id === "sapporo-teine");
  const load = async (answer) => { globalThis.fetch = async (url) => answer(url.includes(`/${teine.gauge.id}/`), url); try { return await loadRecorded(teine); } finally { globalThis.fetch = fetch; } };
  const file = (url, reading) => { const [, day, hour] = /(\d{8})_(\d\d)\.json/.exec(url); return new Response(JSON.stringify({ [`${day}${hour}0000`]: reading })); };
  const both = await load((gauge, url) => file(url, gauge ? { precipitation1h: [3, 0] } : { temp: [-1, 0], humidity: [90, 0], precipitation1h: [1, 0] })), [time] = Object.keys(both.hours);
  const at = (air, gauged = both.gauge.hours[time]) => { const { temp, mm, phase, gauged: used = false } = gaugedHour(both.hours[time], 17, gauged, 576, air); return [temp, mm, phase, used]; };
  assert.deepEqual(at({ temp: 6, rh: 90 }), [-1, 3, "rain", true]);
  assert.deepEqual(at({ temp: -4, rh: 90 }), [-1, 1, "snow", false]); // snow on the slopes
  assert.deepEqual(at({ temp: 1.2, rh: 90 }), [-1, 1, "snow", false]); // slush there
  assert.deepEqual(at({ temp: 6, rh: 90 }, null), [-1, 1, "snow", false]); // no reading from the gauge
  assert.equal(at({ temp: 6, rh: 90 }, { mm: 0 })[2], null); // dry there
  assert.equal(gaugedHour(undefined, 17, undefined, 576, undefined), null);
  const alone = await load((gauge, url) => (gauge ? new Response("", { status: 404 }) : file(url, { temp: [4, 0] })));
  assert.equal(alone.gauge, null);
  assert.equal(alone.hours[time].temp, 4);
});
