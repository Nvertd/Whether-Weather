import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { complete, RESORTS } from "../tools/resorts.mjs";
import { checked, page } from "../tools/checklist.mjs";

const bare = complete({ id: "bare", name: "Bare Peak", place: "Somewhere, Japan", at: [43, 142], main: 900, bands: [{ m: 500, name: "Base" }, { m: 700, name: "Middle" }, { m: 900, name: "Top" }] });
const state = (resort) => Object.fromEntries(checked([resort]).map(({ part, open }) => [part.name, open]));

test("the checklist in docs/ is up to date: node tools/checklist.mjs --write", () => {
  assert.equal(readFileSync(new URL("../docs/resort-checklist.md", import.meta.url), "utf8"), page());
});
test("nothing that a page can't do without is missing", () => {
  for (const { part, resort, open } of checked()) if (!part.until) assert.deepEqual(open, [], `${resort.name}: ${part.name}`);
});
test("a resort without sources has them on its list, and one with old handwork too", () => {
  const list = state(bare);
  assert.deepEqual(list["Name, place and altitudes"], []);
  for (const name of ["3D model", "Lift status and facts", "Live cameras", "Weather station", "Satellite picture"]) assert.equal(list[name], null, name);
  const old = state({ ...RESORTS[0], done: { ...RESORTS[0].done, view: 70, temperature: 60 } });
  assert.match(old["Pictures shown while the model loads"][0], /version 66/); // the view has been changed since
  assert.match(old["Correction of the temperature"][0], /version 60/);
});
test("a resort has three to five altitudes, and of five one is folded", () => {
  const five = [500, 600, 700, 800, 900].map((m) => ({ m, name: `At ${m}` })), named = (bands) => state({ ...bare, bands })["Name, place and altitudes"];
  assert.equal(named([five[0], five[4]]).length, 1);
  assert.match(named(five)[0], /folded/);
  assert.deepEqual(named(five.map((b, i) => ({ ...b, folded: i === 2 }))), []);
  assert.match(named(five.map((b, i) => ({ ...b, folded: i === 0 })))[0], /folded/);
});
