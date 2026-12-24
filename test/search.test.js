import test from "node:test";
import assert from "node:assert/strict";
import { findResorts } from "../js/search.js";
import { RESORTS, SOON } from "../js/resorts.js";

const names = (query, list = [...RESORTS, ...SOON]) => findResorts(query, list).map((r) => r.name);

test("resorts are found by name, place and Japanese name", () => {
  assert.deepEqual(names("  HAPPO-one "), ["Happo One"]);
  assert.deepEqual(names("goryu"), ["Hakuba Goryu"]);
  assert.deepEqual(names("hokkaido"), ["Sapporo Teine"]);
  assert.deepEqual(names("斑尾"), ["Madarao"]);
  assert.deepEqual(names("hakuba nagano"), ["Happo One", "Hakuba Goryu", "Hakuba Iwatake"]);
  assert.deepEqual(names("zermatt"), []);
});
test("an empty search shows all", () => assert.equal(names("").length, 6));
