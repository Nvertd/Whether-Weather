// What the head of page.html needs before the program is there: the names of every resort and the words of the page itself, in every language.
import { readFileSync } from "node:fs";
import { RESORTS } from "../js/resorts.js";
import { LANGUAGES, wordsIn } from "../js/lang.js";
import { named, placeWords } from "../js/places.js";

const languages = Object.keys(LANGUAGES);
/** { id: { en: { name, place }, ja: … } } */
export const names = Object.fromEntries(RESORTS.map((r) => [r.id, Object.fromEntries(languages.map((to) => { const { name, place } = named({ ...r, also: "" }, to); return [to, { name, place: placeWords(place, to) }]; }))]));
/** { ja: { "Settings": "設定" }, … }: the texts of `data-t` and `data-label` in page.html. */
export function pageWords() {
  const all = [...readFileSync(new URL("../page.html", import.meta.url), "utf8").matchAll(/data-(?:t|label)="([^"]+)"/g)].map((m) => m[1]);
  return Object.fromEntries(languages.filter((to) => to !== "en").map((to) => [to, Object.fromEntries([...new Set(all)].map((text) => [text, wordsIn(to, text)]))]));
}
/** Text for a place inside of <script>. */
export const inScript = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
/** The page with both written in. `looks` adds what else each resort needs: { id: { dark, light, model } }. */
export const fill = (page, looks) => page.replace("const LOOKS = {}, PAGE_WORDS = {};", () => `const LOOKS = ${inScript(Object.fromEntries(RESORTS.map((r) => [r.id, { names: names[r.id], ...looks[r.id] }])))}, PAGE_WORDS = ${inScript(pageWords())};`);
