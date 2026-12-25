import test from "node:test";
import assert from "node:assert/strict";
import { lastDays, latest } from "../js/sources/hasuike.js";

const row = (day, fell, depth) => [day, "金", "雪", fell, depth, 0, 2, -3];
const feed = { data: { 2025: [row("12-24", 9, 80), row("12-28", 1, 60), row("12-29", 0, 60), row("12-30", 0, 55), row("12-31", 7, 60)], 2026: [row("01-01", 2, 61), row("01-02", 0, 60), row("01-03", 37, 94), row("01-04", null, null), row("01-05", 5, 99)] } };

test("the last mornings are found across the new year, and only up to today", () => {
  const days = lastDays(feed, "2026-01-03");
  assert.deepEqual(days.map((d) => d.day), ["2025-12-28", "2025-12-29", "2025-12-30", "2025-12-31", "2026-01-01", "2026-01-02", "2026-01-03"]);
  assert.deepEqual(latest(days, "2026-01-03"), { time: "2026-01-03T09:00", depth: 94, new3: 39, new7: 47 });
});
test("a sum with a missing morning is not given, and an old reading counts for nothing", () => {
  const days = lastDays(feed, "2026-01-05");
  assert.deepEqual(latest(days, "2026-01-05"), { time: "2026-01-05T09:00", depth: 99, new3: null, new7: null });
  assert.equal(latest(days, "2026-01-09"), null);
  assert.deepEqual(lastDays({}, "2026-01-05"), []);
});
