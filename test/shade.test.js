import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readGround } from "../js/shade.js";
import { RESORTS } from "../js/resorts.js";

const ground = readGround(JSON.parse(fs.readFileSync(new URL(`../${RESORTS[0].ground}`, import.meta.url))));
const TOP = [-103.6, 554.9], BASE = [1789.3, 74.3]; // the gondola's stations

test("the ground has the stations at their altitudes", () => {
  assert.ok(Math.abs(ground.altitude(...TOP) - 1400) < 30);
  assert.ok(Math.abs(ground.altitude(...BASE) - 770) < 30);
  assert.ok(Number.isNaN(ground.altitude(1e6, 0)));
});
test("the ridge takes the sun from a spot when it is under the skyline", () => {
  // Skylines from the full 30 m terrain: west of the top station 18.1 degrees, south-west 8.1. South of the base 14.9.
  assert.equal(ground.light(...TOP, 270, 16), 0);
  assert.equal(ground.light(...TOP, 270, 20), 1);
  assert.equal(ground.light(...TOP, 225, 6), 0);
  assert.equal(ground.light(...TOP, 225, 10), 1);
  assert.equal(ground.light(...BASE, 180, 13), 0);
  assert.equal(ground.light(...BASE, 180, 17), 1);
});
