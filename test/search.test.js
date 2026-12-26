import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { areaOf, findResorts, markMatches, nameFor, oneArea, shared } from "../js/areas.js";
import { onMap } from "../js/worldmap.js";
import { layout, unitsOf } from "../js/spread.js";
import { SIZE } from "../js/world.js";
import { listFile, RESORTS, SHARED } from "../tools/resorts.mjs";
import { openResort, RESORTS as SHORT } from "../js/resorts.js";
import { SOON } from "../js/soon.js";

const names = (query, list = [...RESORTS, ...SOON]) => findResorts(query, list).map((r) => r.name);

test("resorts are found by name, place and Japanese name", () => {
  assert.deepEqual(names("  HAPPO-one "), ["Happo One"]);
  assert.deepEqual(names("goryu"), ["Hakuba Goryu", "Hakuba47"]);
  assert.deepEqual(names("teine"), ["Sapporo Teine"]);
  assert.deepEqual(names("斑尾"), ["Madarao Kogen", "Tangram"]);
  assert.deepEqual(names("hakuba goryu nagano"), ["Hakuba Goryu", "Hakuba47"]);
  assert.deepEqual(names("zermatt"), []);
});
test("areas come first, then words that start with the search, then the rest", () => {
  const list = [{ name: "Moiwa", place: "A" }, { name: "Big Iwatake", place: "A" }, { name: "One", place: "A", area: "Kiwa Valley" }, { name: "Two", place: "A", area: "Iwa Valley" }, { name: "Three", place: "Iwaki" }];
  assert.deepEqual(names("iwa", list), ["Two", "One", "Big Iwatake", "Three", "Moiwa"]);
  assert.equal(names("kogen").indexOf("Giant") < names("kogen").indexOf("Akakura Kanko"), true); // Shiga Kogen before Myoko, which is only also called Myoko Kogen
});
test("a match nearer to the front comes first", () => {
  const areas = [...new Set(findResorts("shig", [...RESORTS, ...SOON]).map((r) => r.area))];
  assert.deepEqual(areas.slice(0, 2), ["Shiga Kogen", "Kita-Shiga"]);
  const list = [{ name: "Oze Iwa", place: "A" }, { name: "Iwa", place: "A" }, { name: "Kamoiwa", place: "A" }, { name: "Moiwa", place: "A" }];
  assert.deepEqual(names("iwa", list), ["Iwa", "Oze Iwa", "Moiwa", "Kamoiwa"]);
  assert.equal(findResorts("hakuba", [...RESORTS, ...SOON])[0].name, "Hakuba Cortina"); // in its area, the names with the match first
});
test("linked resorts stand next to each other, the found one first", () => {
  assert.deepEqual(names("hakuba47"), ["Hakuba47", "Hakuba Goryu"]);
  assert.deepEqual(names("tangram"), ["Tangram", "Madarao Kogen"]);
  assert.equal(names("terakoya").length, 13);
  const all = names("").map((name) => [...RESORTS, ...SOON].find((r) => r.name === name).linked).filter((l, i, list) => l && l !== list[i - 1]);
  assert.equal(new Set(all).size, all.length);
});
test("every shared mountain has its members, and its model knows whose each part is", () => {
  for (const { id, members, model } of SHARED) {
    const { areas } = JSON.parse(readFileSync(new URL(`../${model}`, import.meta.url))).asset.extras;
    assert.deepEqual(areas.ids, members);
    assert.equal(areas.cells.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b), areas.wide * areas.high);
    for (const member of members) assert.equal(RESORTS.find((r) => r.id === member).linked, id);
  }
});
test("the matching letters are marked", () => {
  assert.deepEqual(markMatches("happoone", "Happo One", "Hakuba, Nagano"), ["<mark>Happo One</mark>", "Hakuba, Nagano"]);
  assert.deepEqual(markMatches("nag hak", "Hakuba Goryu", "Hakuba, Nagano"), ["<mark>Hak</mark>uba Goryu", "Hakuba, <mark>Nag</mark>ano"]);
  assert.deepEqual(markMatches("", "Moiwa"), ["Moiwa"]);
  assert.deepEqual(markMatches("iwa", "Moiwa"), ["Mo<mark>iwa</mark>"]);
});
test("an empty search shows all", () => assert.equal(names("").length, RESORTS.length + SOON.length));

test("an area opens once and as a whole, and all are open when fully zoomed in", () => {
  const units = unitsOf([...RESORTS, ...SOON].map((r) => { const [x, y] = onMap(r.at); return { r, x, y }; })), wide = (name) => name.length * 7.1 + 12;
  const areas = units.filter((u) => u.members.length > 1).map((u) => u.key), all = RESORTS.length + SOON.length;
  for (const [w, h] of [[378, 378], [1476, 928]]) {
    let old;
    for (let k = 0.1; k < 60; k *= 1.05) {
      old = layout(units, k, { w, h }, wide, nameFor, old);
      assert.equal(old.marks.reduce((sum, m) => sum + m.members.length, 0), all); // none is missing or there twice
      for (const area of areas) assert.equal(old.marks.filter((m) => m.members.length > 1 && m.members.some((p) => p.r.area === area)).length + old.hubs.filter((o) => o.name === area).length, 1);
    }
    assert.equal(old.hubs.length, areas.length);
  }
});
test("the area in the middle of the map opens first, one that was asked for before it, and the names on the screen stay few", () => {
  const units = unitsOf([...RESORTS, ...SOON].map((r) => { const [x, y] = onMap(r.at); return { r, x, y }; })), wide = (name) => name.length * 7.1 + 12, screen = { w: 378, h: 378 };
  const middle = (name) => units.find((u) => u.key === name), open = (k, mid, asked) => layout(units, k, screen, wide, nameFor, undefined, mid, asked).hubs.map((o) => o.name);
  for (const name of ["Hakuba Valley", "Niseko", "Lake Shirakaba", "Bandai"]) {
    assert.equal(open(13, middle(name))[0], name);
    assert.ok(open(13, middle(name)).length < open(13).length, name);
    assert.deepEqual(open(8, middle(name)), []);
  }
  assert.equal(open(13, middle("Lake Shirakaba"), "Hakuba Valley")[0], "Hakuba Valley");
});
test("the map puts places where they belong", () => {
  assert.equal(onMap([0, 0])[0], SIZE / 2);
  const [happo, teine] = [RESORTS[0].at, RESORTS.find((r) => r.name === "Sapporo Teine").at].map(onMap);
  assert.ok(teine[0] > happo[0] && teine[1] < happo[1]); // Hokkaido is to the north-east
});
test("close resorts share a mark, named after what they have in common", () => {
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

test("the short list of the page is up to date, and the rest of a resort loads when it opens", async () => {
  assert.equal(readFileSync(new URL("../js/list.js", import.meta.url), "utf8"), listFile(), "run node tools/list.mjs");
  assert.deepEqual(SHORT.map((r) => [r.key, r.also, r.place, r.linked]), RESORTS.map((r) => [r.key, r.also, r.place, r.linked]));
  assert.deepEqual(await openResort("hakuba-goryu"), RESORTS.find((r) => r.id === "hakuba-goryu"));
});
