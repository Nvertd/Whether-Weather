import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHANGES } from "../js/changes.js";

test("the change log starts with the released version and goes back in time", () => {
  const { version } = JSON.parse(readFileSync(new URL("../assets/releases.json", import.meta.url)))[0];
  assert.equal(CHANGES[0].version, +version);
  CHANGES.slice(1).forEach((c, i) => { assert.ok(c.version < CHANGES[i].version); assert.ok(c.date <= CHANGES[i].date); });
});
