import test from "node:test";
import assert from "node:assert/strict";
import { setUnit, deg, windNumber, metres, roughly, snowAmount, rainAmount, rainNumber, deep, clock, hourName, farNumber, farUnit } from "../js/units.js";

test("the units a new visitor sees", () => {
  assert.deepEqual([deg(-3.6), windNumber(36), metres(1831), roughly(1440), snowAmount(7), rainAmount(0.4), deep(61), clock("2026-12-24T17:05"), hourName("2026-12-24T07:00")],
    ["−4°", 36, "1,831 m", "1,450 m", "7 cm", "under 1 mm", "60", "17:05", "07"]);
});
test("visibility has a bare number and one unit for the row", () => {
  assert.deepEqual([24140, 9960, 3200, 40].map(farNumber), ["24", "10", "3.2", "0.04"]);
  assert.equal(farUnit(), "km"); // the default, before the test below changes it
});
test("the other units", () => {
  for (const [key, value] of [["temp", "f"], ["wind", "ms"], ["snow", "in"], ["rain", "in"], ["height", "ft"], ["clock", "h12"]]) setUnit(key, value);
  assert.deepEqual([deg(0), windNumber(36), metres(1000), snowAmount(25.4), rainAmount(2.54), rainNumber(0.06), deep(61), clock("00:05"), clock("12:00"), hourName("23:00")],
    ["32°", 10, "3,281 ft", "10 in", "0.1 in", "&lt;.01", "24", "12:05 am", "12:00 pm", "11pm"]);
  setUnit("wind", "parsecs"); // an unknown unit changes nothing
  assert.equal(windNumber(36), 10);
});
