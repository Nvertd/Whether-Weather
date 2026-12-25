import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { WORDS } from "../js/words.js";
import { wordsIn } from "../js/lang.js";
import { named, placeWords } from "../js/places.js";
import { RESORTS } from "../tools/resorts.mjs";
import { SOON } from "../js/soon.js";
import { pageWords } from "../tools/looks.mjs";

const root = new URL("../", import.meta.url), code = ["js/", "js/sources/"].flatMap((folder) => readdirSync(new URL(folder, root)).filter((f) => f.endsWith(".js") && f !== "words.js").map((f) => readFileSync(new URL(folder + f, root), "utf8")));
const asked = new Set([...code.flatMap((text) => [...text.matchAll(/(?<![\w.$])t\(("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]))), ...Object.keys(pageWords().ja)]);

test("every text of the page has its words in all languages, and none is left over", () => {
  assert.ok(asked.size > 400);
  assert.deepEqual([...asked].filter((text) => !WORDS[text]), []);
  assert.deepEqual(Object.keys(WORDS).filter((text) => !asked.has(text)), []);
});
test("a translation has the same places to fill in and the same markup", () => {
  const holes = (text) => [...text.matchAll(/\{\w+\}|#/g)].map(([hole]) => hole).filter((hole, i, all) => all.indexOf(hole) === i).sort(), tags = (text) => [...text.matchAll(/<\/?b>/g)].length;
  for (const [text, all] of Object.entries(WORDS)) {
    assert.equal(all.length, 2, text);
    for (const words of all) { assert.deepEqual(holes(words), holes(text), text); assert.equal(tags(words), tags(text), text); assert.ok(words && (!words.includes('"') || text.includes('"')), text); }
  }
});
test("values are filled in, and a note on the meaning stays out of sight", () => {
  assert.equal(wordsIn("ja", "{n} of {all} lifts running", { n: 0, all: 19 }), "19基中0基が運行中");
  assert.equal(wordsIn("en", "Poor|visibility"), "Poor");
});
test("names in every language are there, and no two resorts share one", () => {
  const warn = console.warn, missing = [];
  console.warn = (words) => missing.push(words);
  for (const to of ["ja", "zh"]) {
    // Read again as if the page were in that language. Without a translation the English name comes back
    const list = [...RESORTS, ...SOON].map((r) => named(r, to));
    assert.equal(new Set(list.map((r) => r.name)).size, list.length);
    for (const r of list) assert.doesNotMatch(placeWords(r.place, to), /[A-Za-z]/, r.key);
    if (to === "ja") for (const r of list) for (const name of [r.name, ...(r.bands ?? []).flatMap((b) => [b.name, b.lift, b.known]), ...(r.lifts?.list ?? []).flatMap((l) => [l.name, l.without?.comment]), r.station?.name, r.station?.word]) assert.doesNotMatch(name ?? "", /^(?!Hakuba47)[A-Za-z]{5}/, `${r.key}: ${name}`);
  }
  console.warn = warn;
  assert.deepEqual(missing, []);
  assert.equal(placeWords(named(RESORTS[0], "zh").place, "zh"), "長野縣白馬村");
  assert.equal(placeWords("Hakuba, Nagano, Japan", "en"), "Hakuba, Nagano, Japan");
});
