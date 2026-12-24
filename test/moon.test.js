import test from "node:test";
import assert from "node:assert/strict";
import { moonAt, moonEvents, moonHeight, moonPhase, passage, sunAt } from "../js/moon.js";

const HAKUBA = [36.7022, 137.8333], DAY = 864e5, start = Date.parse("2026-12-01T00:00+09:00");

test("a full moon is up at midnight and a new moon at noon", () => {
  assert.ok(moonHeight(Date.parse("2026-12-24T00:00+09:00"), HAKUBA) > 45);
  assert.ok(moonHeight(Date.parse("2026-12-09T00:00+09:00"), HAKUBA) < -30);
});
test("rises and sets take turns, about 12.4 hours apart, and some days miss one", () => {
  const events = moonEvents(start, start + 30 * DAY, HAKUBA);
  events.slice(1).forEach((e, i) => {
    assert.notEqual(e.up, events[i].up);
    assert.ok(e.at - events[i].at > 8 * 36e5 && e.at - events[i].at < 17 * 36e5);
  });
  const rises = new Set(events.filter((e) => e.up).map((e) => Math.floor((e.at - start) / DAY)));
  assert.equal(rises.size, 29); // 30 days, 29 moonrises
});
test("the far north can go without either", () => assert.equal(moonEvents(Date.parse("2026-12-24T00:00Z"), Date.parse("2026-12-25T00:00Z"), [85, 0]).length, 0));
test("times agree with the National Astronomical Observatory of Japan for Nagano, December 2025", () => {
  const known = "1:53s 13:37r 3:05s 14:08r 4:21s 14:45r 5:40s 15:31r 6:59s 16:27r 8:11s 17:34r 9:12s 18:47r 10:01s 20:01r 10:39s 21:13r 11:10s 22:20r 11:37s 23:22r 12:01s".split(" ");
  const from = Date.parse("2025-12-01T00:00+09:00"), events = moonEvents(from, from + 12 * DAY, [36.65, 138.1833]);
  assert.equal(events.length, known.length); // the moon does not rise on the 12th
  events.forEach((e, i) => {
    const [, h, m, kind] = known[i].match(/(\d+):(\d+)(.)/), minutes = ((e.at - from) % DAY) / 60e3;
    assert.equal(e.up, kind === "r");
    assert.ok(Math.abs(minutes - (+h * 60 + +m)) <= 5, `${known[i]} came out as ${minutes / 60}`);
  });
});
test("the phase is right at known moments", () => {
  for (const [at, phase] of [["2024-01-11T11:57Z", 0], ["2024-01-18T03:53Z", 0.25], ["2024-01-25T17:54Z", 0.5], ["2024-02-02T23:18Z", 0.75]]) {
    const off = Math.abs(moonPhase(Date.parse(at)) - phase);
    assert.ok(Math.min(off, 1 - off) < 0.003, `${at}: ${moonPhase(Date.parse(at))}`);
  }
});

test("sun and moon stand where PyEphem puts them", () => {
  const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not within ${by} of ${b}`);
  { const got = sunAt(Date.parse("2026-12-25T09:00+09:00"), HAKUBA); near(got.height, 18.02, 0.4); near(got.azimuth, 139.68, 0.5); }
  { const got = sunAt(Date.parse("2026-12-25T15:00+09:00"), HAKUBA); near(got.height, 14.92, 0.4); near(got.azimuth, 224.75, 0.5); }
  { const got = moonAt(Date.parse("2026-12-24T20:00+09:00"), HAKUBA); near(got.height, 35.23, 0.4); near(got.azimuth, 81.35, 0.5); }
  { const got = sunAt(Date.parse("2027-06-21T05:30+09:00"), HAKUBA); near(got.height, 10.03, 0.4); near(got.azimuth, 68.10, 0.5); }
  { const got = moonAt(Date.parse("2027-06-21T05:30+09:00"), HAKUBA); near(got.height, 4.50, 0.4); near(got.azimuth, 234.72, 0.5); }
});
test("a way over the sky runs from rise to set, and at night it is the next one", () => {
  const noon = Date.parse("2026-12-25T12:00+09:00"), way = passage(sunAt, noon, HAKUBA);
  assert.ok(way[0].height < 2.5 && way.at(-1).height < 2.5 && way.length > 55 && way.length < 62);
  assert.deepEqual(passage(sunAt, Date.parse("2026-12-24T22:00+09:00"), HAKUBA).length, way.length);
});
