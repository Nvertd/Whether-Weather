import test from "node:test";
import assert from "node:assert/strict";
import { areaOf, findResorts, markMatches, nameFor, oneArea, shared } from "../js/areas.js";
import { groups, onMap } from "../js/worldmap.js";
import { SIZE } from "../js/world.js";
import { RESORTS } from "../js/resorts.js";
import { SOON } from "../js/soon.js";

const names = (query, list = [...RESORTS, ...SOON]) => findResorts(query, list).map((r) => r.name);

test("resorts are found by name, place and Japanese name", () => {
  assert.deepEqual(names("  HAPPO-one "), ["Happo One"]);
  assert.deepEqual(names("goryu"), ["Hakuba Goryu"]);
  assert.deepEqual(names("teine"), ["Sapporo Teine"]);
  assert.deepEqual(names("斑尾"), ["Madarao Kogen", "Tangram"]);
  assert.deepEqual(names("hakuba goryu nagano"), ["Hakuba Goryu"]);
  assert.deepEqual(names("zermatt"), []);
});
test("areas come first, then words that start with the search, then the rest", () => {
  const list = [{ name: "Moiwa", place: "A" }, { name: "Big Iwatake", place: "A" }, { name: "One", place: "A", area: "Kiwa Valley" }, { name: "Two", place: "A", area: "Iwa Valley" }, { name: "Three", place: "Iwaki" }];
  assert.deepEqual(names("iwa", list), ["Two", "One", "Big Iwatake", "Three", "Moiwa"]);
  assert.equal(names("kogen").indexOf("Giant") < names("kogen").indexOf("Akakura Kanko"), true); // Shiga Kogen before Myoko, which is only also called Myoko Kogen
});
test("a match nearer to the front comes first", () => {
  const areas = [...new Set(findResorts("shig", SOON).map((r) => r.area))];
  assert.deepEqual(areas.slice(0, 2), ["Shiga Kogen", "Kita-Shiga"]);
  const list = [{ name: "Oze Iwa", place: "A" }, { name: "Iwa", place: "A" }, { name: "Kamoiwa", place: "A" }, { name: "Moiwa", place: "A" }];
  assert.deepEqual(names("iwa", list), ["Iwa", "Oze Iwa", "Moiwa", "Kamoiwa"]);
  assert.equal(findResorts("hakuba", [...RESORTS, ...SOON])[0].name, "Hakuba Cortina"); // in its area, the names with the match first
});
test("the matching letters are marked", () => {
  assert.deepEqual(markMatches("happoone", "Happo One", "Hakuba, Nagano"), ["<mark>Happo One</mark>", "Hakuba, Nagano"]);
  assert.deepEqual(markMatches("nag hak", "Hakuba Goryu", "Hakuba, Nagano"), ["<mark>Hak</mark>uba Goryu", "Hakuba, <mark>Nag</mark>ano"]);
  assert.deepEqual(markMatches("", "Moiwa"), ["Moiwa"]);
  assert.deepEqual(markMatches("iwa", "Moiwa"), ["Mo<mark>iwa</mark>"]);
});
test("an empty search shows all", () => assert.equal(names("").length, RESORTS.length + SOON.length));

test("the map puts places where they belong", () => {
  assert.equal(onMap([0, 0])[0], SIZE / 2);
  const [happo, teine] = [RESORTS[0].at, SOON.find((r) => r.name === "Sapporo Teine").at].map(onMap);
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
  const all = [...RESORTS, ...SOON], area = (query) => oneArea(findResorts(query, all), all)?.map((r) => r.name) ?? null;
  for (const query of ["Hakuba Valley", "hakuba", "iwatake", "白馬バレー"]) assert.equal(area(query)?.length, 10, query);
  for (const [query, many] of [["shiga kogen", 18], ["Lake Shirakaba", 8], ["Myōkō", 7], ["yakebitaiyama", 18], ["ニセコ", 5]]) assert.equal(area(query)?.length, many, query);
  for (const query of ["nagano", "furano", "zermatt", ""]) assert.equal(area(query), null);
  assert.equal(areaOf(SOON.find((r) => r.name === "Furano"), all), null);
  assert.equal(areaOf({ name: "Alone", area: "Somewhere" }, all), null); // one resort makes no area
  assert.equal(nameFor(areaOf(RESORTS[0], all)), "Hakuba Valley");
});
test("every resort in the list is in Japan, once, with a town and its prefecture", () => {
  assert.equal(new Set(SOON.map((r) => r.name)).size, SOON.length);
  for (const { name, place, at: [lat, lon] } of SOON) assert.ok(lat > 34 && lat < 45 && lon > 132 && lon < 144 && /^\w+, \w+, Japan$/.test(place), name);
});
