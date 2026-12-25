import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STATUS, readLifts, loadLifts } from "../js/lifts.js";
import { remark } from "../js/sources/gelandemap.js";
import { RESORTS } from "../js/resorts.js";

const happo = RESORTS.find((r) => r.id === "happo-one");

// From the real feed, 2026-12-24 11:43 UTC, cut to three lifts
const feed = {
  enabled: true, stale: false, fetchedAt: "2026-12-24T11:43:01.000000Z", updatedAt: "2026-12-24T08:57:01.000000Z",
  lifts: {
    60: { name: "八方尾根ゴンドラリフト「アダム」", status: "TODAY_CLOSED", comment: "上り最終14:00", startTime: "08:00", endTime: "16:00", updateDate: "2026-12-24T08:50:07.000000Z" },
    65: { name: "国際第1ペア", status: "SUSPENDED", comment: "営業期間外", startTime: "21:00", endTime: "", updateDate: "2026-12-03T11:48:57.000000Z" },
    53: { name: "グラートクワッド", status: "SOMETHING_NEW", comment: "", startTime: "09:00", endTime: "14:30", updateDate: "2026-12-24T08:50:07.000000Z" },
  },
};
const read = readLifts(happo, feed, "2026-12-24T11:43:18.000Z");
const lift = (id) => read.lifts.find((l) => l.id === id);

test("status, hours and remarks", () => {
  assert.equal(read.officialUpdatedAt, "2026-12-24T08:57:01.000000Z");
  assert.deepEqual([lift(60).status, lift(60).open, lift(60).close, lift(60).comment], ["TODAY_CLOSED", "08:00", "16:00", "Last ride up 14:00"]);
  assert.deepEqual([lift(65).open, lift(65).close, lift(65).length_source], [null, null, "estimate"]);
  assert.equal(remark("強風のため"), "強風のため");
});
test("a status we don't know, or a lift that is missing, is unknown", () => {
  assert.equal(lift(53).status, "UNKNOWN");
  assert.equal(lift(54).status, "UNKNOWN");
  assert.throws(() => readLifts(happo, { enabled: false }, ""));
  assert.throws(() => readLifts(happo, { enabled: true, lifts: {} }, ""));
});
test("only the gondola's ride time is published", () => {
  assert.deepEqual(read.lifts.filter((l) => l.ride_source === "published").map((l) => [l.name, l.ride_min]), [["Gondola Adam", 8]]);
});
test("every lift in the 3D model has exactly one entry", () => {
  const glb = readFileSync(new URL("../resorts/happo-one/model.json", import.meta.url));
  const { parts: nodes } = JSON.parse(glb);
  assert.deepEqual(read.lifts.flatMap((l) => l.modelNames).sort(), nodes.filter((n) => n.extras?.name_ja).map((n) => n.name).sort());
});
test("the site is asked once a minute, and a failure is passed on", async (t) => {
  let now = 1e12, asked = 0, up = true;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async () => { asked++; return { ok: up, status: 500, json: async () => feed }; });
  await loadLifts(happo);
  await loadLifts(happo);
  assert.equal(asked, 1);
  now += 61e3; up = false;
  await assert.rejects(loadLifts(happo));
  await assert.rejects(loadLifts(happo));
  assert.equal(asked, 2);
  now += 61e3; up = true;
  assert.equal((await loadLifts(happo)).lifts.length, 19);
});
test("a running lift is closing in the last half hour before its closing time, and only then", async () => {
  const { showing, LIFT_COLORS } = await import("../js/liftview.js");
  const l = { status: "OPERATING", close: "16:00" };
  assert.deepEqual(["15:29", "15:30", "16:00", "16:01"].map((t) => showing(l, t).status), ["OPERATING", "CLOSING", "CLOSING", "OPERATING"]);
  assert.equal(showing({ ...l, status: "SUSPENDED" }, "15:45").status, "SUSPENDED");
  assert.equal(showing({ ...l, close: null }, "15:45").status, "OPERATING");
  for (const status of Object.keys(STATUS)) assert.match(LIFT_COLORS[status], /^#/);
});
