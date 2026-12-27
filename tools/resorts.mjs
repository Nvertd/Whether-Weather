// All files of all resorts, for the tools and the tests. The page itself loads only the resort that opens: js/resorts.js.
import { complete } from "../js/resorts.js";
export { complete };
import { named } from "../js/places.js";

/** The resorts that can be opened, in the order of the search. A new one gets its id in here, and then `node tools/list.mjs` runs. */
export const IDS = [
  "happo-one",
  "hakuba-cortina", "hakuba-goryu", "hakuba-iwatake", "hakuba-norikura", "hakuba-sanosaka", "hakuba47", "jiigatake", "kashimayari", "tsugaike",
  "giant", "hasuike", "higashidateyama", "hoppo-bunadaira", "ichinose-diamond", "ichinose-family", "ichinose-yamanokami", "kumanoyu", "maruike", "nishidateyama",
  "okushiga-kogen", "shibutoge", "sun-valley", "takamagahara-mammoth", "tannenomori-okojo", "terakoya", "yakebitaiyama", "yokoteyama",
  "madarao-kogen", "tangram", "nozawa-onsen", "sapporo-teine",
];
/** The mountains that linked resorts share. Each has one model, view and satellite picture for all of its `members`. A chain of linked resorts that is too large for one model has several of these. */
const MOUNTAIN_IDS = ["goryu-47", "cortina-norikura", "shiga-central", "yakebitaiyama-okushiga", "yokoteyama-kumanoyu", "madarao-tangram"];

const files = (ids) => Promise.all(ids.map(async (id) => (await import(`../resorts/${id}/resort.js`)).default));
export const SHARED = await files(MOUNTAIN_IDS);
const mountainOf = (id) => SHARED.find((m) => m.members.includes(id));
const PLAIN = await files(IDS);
export const RESORTS = PLAIN.map((r) => named(complete(r, mountainOf(r.id))));

/** js/list.js: what the page needs of every resort from the start. */
export function listFile() {
  const short = PLAIN.map(({ id, name, also, place, area, at, words }) => ({ id, name, also, place, area, at, linked: mountainOf(id)?.id, words: { [name]: words[name] } }));
  const loads = (ids) => ids.map((id) => `  "${id}": () => import("../resorts/${id}/resort.js"),`).join("\n");
  return `// Made by tools/list.mjs from the files of the resorts: change those, not this.
// What the search and the map show of each resort that can be opened, and how the rest of it is loaded.
export const LIST = [
${short.map((r) => `  ${JSON.stringify(r)},`).join("\n")}
];
export const FILES = {
${loads(IDS)}
};
export const MOUNTAINS = {
${loads(MOUNTAIN_IDS)}
};
`;
}
