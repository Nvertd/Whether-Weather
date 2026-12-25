import test from "node:test";
import assert from "node:assert/strict";
import { areaOf, findResorts, nameFor, oneArea, shared } from "../js/areas.js";
import { groups, onMap } from "../js/worldmap.js";
import { SIZE } from "../js/world.js";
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

test("the map puts places where they belong", () => {
  assert.equal(onMap([0, 0])[0], SIZE / 2);
  const [happo, teine] = [RESORTS[0].at, SOON.at(-1).at].map(onMap);
  assert.ok(teine[0] > happo[0] && teine[1] < happo[1]); // Hokkaido is to the north-east
});
test("close resorts share a mark, named after what they have in common", () => {
  const all = groups([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 90, y: 0 }], 30);
  assert.deepEqual(all.map((g) => [g.x, g.members.length]), [[5, 2], [90, 1]]);
  assert.equal(shared(["Hakuba, Nagano, Japan", "Iiyama, Nagano, Japan"]), "Nagano");
  assert.equal(shared(["Hakuba, Nagano, Japan", "Sapporo, Hokkaido, Japan"]), "Japan");
  assert.equal(shared(["Hakuba, Nagano, Japan", "Hakuba, Nagano, Japan"]), "Hakuba");
});
test("a search that stays in one area leads to the whole area", () => {
  const all = [...RESORTS, ...SOON], area = (query) => oneArea(findResorts(query, all), all)?.map((r) => r.name) ?? null, valley = ["Happo One", "Hakuba Goryu", "Hakuba Iwatake"];
  for (const query of ["Hakuba Valley", "hakuba", "iwatake", "白馬バレー"]) assert.deepEqual(area(query), valley);
  for (const query of ["nagano", "madarao", "zermatt", ""]) assert.equal(area(query), null);
  assert.equal(areaOf(SOON.at(-1), all), null);
  assert.equal(areaOf({ name: "Alone", area: "Somewhere" }, all), null); // one resort makes no area
  assert.equal(nameFor(areaOf(RESORTS[0], all)), "Hakuba Valley");
});
