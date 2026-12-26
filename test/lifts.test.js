import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STATUS, readLifts, loadLifts } from "../js/lifts.js";
import { remark } from "../js/sources/gelandemap.js";
import { RESORTS } from "../tools/resorts.mjs";
import { statusOf } from "../js/sources/hakubavalley.js";
import { lifts as tableOf } from "../worker/helper.js";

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
  const l = { status: "OPERATING", open: "08:30", close: "16:00" }, at = (time, changed, lift = l) => showing(lift, `2026-12-25T${time}`, changed).status;
  assert.deepEqual(["08:30", "15:29", "15:30", "16:00"].map((t) => at(t)), ["OPERATING", "OPERATING", "CLOSING", "CLOSING"]);
  assert.equal(at("15:45", null, { ...l, status: "SUSPENDED" }), "SUSPENDED");
  assert.equal(at("23:00", null, { ...l, open: null, close: null }), "OPERATING");
  // Left as running overnight, unless it was set since
  assert.deepEqual([at("16:01"), at("23:00", "2026-12-24T11:48"), at("08:29", "2026-12-24T11:48")], ["TODAY_CLOSED", "TODAY_CLOSED", "STANDBY"]);
  assert.deepEqual([at("16:20", "2026-12-25T16:10"), at("08:10", "2026-12-25T07:50")], ["OPERATING", "OPERATING"]);
  for (const status of Object.keys(STATUS)) assert.match(LIFT_COLORS[status], /^#/);
});

test("Shiga Kogen's own statuses, and a lift that they leave out", () => {
  const lift = (id, status, open = "08:30", close = "16:00") => ({ id, status, name: { ja: "x" }, biztime: { open, close } });
  const feed = [{ rid: "15", lift: [lift("47", 1), lift("48", 2), lift("49", 3), lift("50", 5), lift("51", 9, "00:00", "00:00")] }];
  const { lifts } = readLifts(RESORTS.find((r) => r.id === "okushiga-kogen"), feed, "");
  assert.deepEqual(lifts.map((l) => l.status), ["OPERATING", "SUSPENDED", "STANDBY", "OPERATION_TEMPORARILY_SUSPENDED", "UNKNOWN", "SUSPENDED"]);
  assert.deepEqual([lifts[0].close, lifts[4].close, lifts[0].ride_source], ["16:00", null, "published"]);
  assert.match(lifts[5].comment, /doesn’t run this winter/);
  assert.throws(() => readLifts(RESORTS.find((r) => r.id === "okushiga-kogen"), [], ""));
});
test("one entry for two lifts, and several for one lift", () => {
  const now = (status) => ({ status, comment: "", startTime: "08:15", endTime: "16:30", updateDate: "2026-12-24T08:37:00Z" });
  const { lifts } = readLifts(RESORTS.find((r) => r.id === "hakuba-goryu"), { enabled: true, fetchedAt: "2026-12-25T00:00:00Z", lifts: { 558: now("OPERATING"), 554: now("TODAY_CLOSED"), 840: now("OPERATING"), 839: now("SUSPENDED") } }, "");
  const of = (name) => lifts.find((l) => l.name === name).status;
  assert.deepEqual(["Alps 2", "Alps 4", "Toomi Sky Four", "Cosmo Four"].map(of), ["OPERATING", "OPERATING", "OPERATING", "UNKNOWN"]);
});
test("one entry for two lifts, with a remark that says which one runs", () => {
  const goryu = RESORTS.find((r) => r.id === "hakuba-goryu");
  const running = (comment) => readLifts(goryu, { enabled: true, fetchedAt: "2026-12-26T04:50:00Z", lifts: { 558: { status: "OPERATING", comment, startTime: "08:15", endTime: "16:30", updateDate: "2026-12-26T04:00:00Z" } } }, "").lifts.filter((l) => l.status === "OPERATING").map((l) => l.name);
  assert.deepEqual(["アルプス第2営業", "アルプス第4営業", ""].map(running), [["Alps 2"], ["Alps 4"], ["Alps 2", "Alps 4"]]);
});
test("a number in Shiga Kogen's feed belongs to one lift", () => {
  const names = new Map();
  for (const r of RESORTS.filter((r) => r.lifts.source === "shigakogen")) for (const { id, name } of r.lifts.list) assert.equal(names.set(id, names.get(id) ?? name).get(id), name, r.id);
});
test("remarks in English", () => {
  assert.equal(remark("※上り最終15：00"), "Last ride up 15:00");
  assert.equal(remark("(定刻8:10)準備ができ次第、運行いたします"), "Starts at 8:10 or when it is ready");
});
test("each lift of a resort has its own id", () => {
  for (const r of RESORTS) assert.equal(new Set(r.lifts.list.map((l) => l.id)).size, r.lifts.list.length, r.id);
});

test("the lifts of Iimori come from the helper, and without it they are unknown", () => {
  const html = `<p id="y-updateDateLift-230" class="detail_date">\n 2026/12/26 00:08 現在 </p><table id="y-lift-table"><tr><th>リフト名</th></tr><tr class="status_open"><td>いいもり第1高速ペアリフト</td><td>運行中</td><td class="br_none">※上り最終15：00</td>
</tr><tr class="status_closed"><td>ミルキーフォーリフト</td><td>運休中</td><td class="br_none"></td></tr></table>`;
  const answer = tableOf(html), resort = RESORTS.find((r) => r.id === "hakuba-goryu"), feed = { enabled: true, fetchedAt: "2026-12-25T15:10:00Z", lifts: { 553: { status: "OPERATING", comment: "" } } };
  assert.equal(answer.updatedAt, "2026-12-25T15:08:00.000Z");
  const of = (more) => Object.fromEntries(readLifts(resort, feed, "", more).lifts.map((l) => [l.id, l])), now = { ...answer, updatedAt: new Date().toISOString() }, live = of(now);
  assert.deepEqual([live[553], live["iimori-1"], live.milky, live.cosmo].map((l) => l.status), ["OPERATING", "OPERATING", "SUSPENDED", "UNKNOWN"]);
  assert.equal(live["iimori-1"].comment, "Last ride up 15:00");
  for (const none of [null, { error: "x" }, { ...answer, updatedAt: "2026-12-20T00:00:00Z" }]) assert.equal(of(none)["iimori-1"].status, "UNKNOWN");
  assert.deepEqual(["運行準備中", "減速運行中", "一時運休", "営業時間外", "運行中", "?"].map(statusOf), ["STANDBY", "OPERATION_SLOWED", "OPERATION_TEMPORARILY_SUSPENDED", "TODAY_CLOSED", "OPERATING", "UNKNOWN"]);
});
