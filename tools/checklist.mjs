// Which resort pages still need work, and what. Everything shared is in one place, so only what a single resort holds can be missing or old.
//   node tools/checklist.mjs          prints what is open
//   node tools/checklist.mjs 91       only what version 91 or a later one asked for
//   node tools/checklist.mjs --write  writes docs/resort-checklist.md. test/checklist.test.js fails while that file is old
// Most of it is read from resorts/<id>/resort.js and the files beside it. Work that only a person can judge has the version of the page
// in which it was last done there, under `done`.
// When a version needs something new from every resort, add it to PARTS with that version, or raise `asked` of a part that has to be done again.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { RESORTS } from "../js/resorts.js";
import { SOON } from "../js/soon.js";
import { spaceOf } from "./space.mjs";
import { untranslated } from "../js/places.js";

const root = new URL("../", import.meta.url), json = (path) => JSON.parse(readFileSync(new URL(path, root)));
const files = (...paths) => paths.filter((path) => !path || !existsSync(new URL(path, root))).map((path) => `the file ${path ?? "is not named"}`);
const lacks = (it, ...keys) => keys.filter((key) => it?.[key] == null || it[key] === "").map((key) => `\`${key}\``);
/** Handwork that is older than what the page asks for. */
const redo = ({ done }, key, asked) => ((done?.[key] ?? 0) < asked ? [done?.[key] ? `do it again: last done in version ${done[key]}` : `\`done.${key}\`, once it is done`] : []);

/**
 * What a resort has to bring. `asked`: the version that last asked for it. `until`: what the page does without it, or nothing when the page can't do without.
 * `open` gives a list of what is still to do, empty when it is complete, or null when the resort has no source for it at all.
 */
export const PARTS = [
  { name: "Name, place and altitudes", asked: 3, open: (r) => [
    ...lacks(r, "id", "name", "place", "at", "timezone", "seasonStart", "seasonEnd", "main"),
    ...(r.bands?.length >= 3 && r.bands.length <= 5 && r.bands.every((b, i) => b.name && b.m > (r.bands[i - 1]?.m ?? 0)) ? [] : ["`bands`: three to five, from the lowest to the highest, each with a name"]),
    ...(r.bands?.filter((b) => b.folded).length === (r.bands?.length === 5 ? 1 : 0) && !r.bands?.[0]?.folded ? [] : ["`folded`: of five altitudes the least important one, never the lowest, and none of fewer"]),
    ...(r.bands?.some((b) => b.m === r.main) ? [] : ["`main` must be the altitude of a band"]),
    ...(SOON.some((s) => s.name === r.name) ? ["take it out of js/soon.js"] : []),
  ] },
  { name: "Lift station of each altitude", asked: 3, until: "the name stands alone", open: (r) => (r.bands.every((b) => b.lift) ? [] : r.bands.filter((b) => !b.lift).map((b) => `\`lift\` at ${b.m} m`)) },
  { name: "Names in Japanese and Chinese", asked: 99, until: "the English name", open: (r) => untranslated(r).map((name) => `“${name}” in words.js`) },
  { name: "3D model", asked: 3, until: "“Unavailable for now”, with the altitudes as a list", open: (r) => {
    if (!r.model) return null;
    const missing = files(r.model);
    if (missing.length) return missing;
    const names = json(r.model).parts.map((p) => p.name);
    return [...["terrain", "base", "runs", "trees"].filter((n) => !names.includes(n)).map((n) => `the part \`${n}\` in the model`), ...r.bands.filter((b) => !b.at).map((b) => `\`at\` at ${b.m} m`)];
  } },
  { name: "First view, wind arrow and colors", asked: 66, until: "a usual view", open: (r) => (!r.model ? null : [...lacks(r.view3d, "wind"), ...redo(r, "view", 66)]) },
  { name: "Pictures shown while the model loads", asked: 66, until: "an empty box", open: (r) => (!r.model ? null : !r.pictures ? ["`pictures`"] : [...files(r.pictures.dark, r.pictures.light), ...redo(r, "pictures", Math.max(66, r.done?.view ?? 0))]) },
  { name: "Lift status and facts", asked: 55, until: "“Unavailable for now”", open: (r) => {
    if (!r.lifts) return null;
    const list = r.lifts.list, all = r.model && !files(r.model).length ? json(r.model).parts.filter((p) => p.extras?.bottom_m != null && (p.extras.area ?? r.id) === r.id).map((p) => p.name) : null, named = list.flatMap((l) => l.parts ?? [l.name]);
    return [...list.flatMap((l) => lacks(l, "id", "type", "seats", "grip", "length").map((key) => `${key} of ${l.name}`)),
      ...(all ? [...named.filter((n) => !json(r.model).parts.some((p) => p.name === n)).map((n) => `${n} in the model`), ...all.filter((n) => !named.includes(n)).map((n) => `${n} in the list of lifts`)] : [])];
  } },
  { name: "Live cameras", asked: 57, until: "“Unavailable for now”", open: (r) => (!r.streams ? null : [...lacks(r, "cams"), ...(r.streams.every((c, i) => c.id && c.name && c.m >= (r.streams[i - 1]?.m ?? 0)) ? [] : ["`streams`: id, name and altitude, from the lowest to the highest"])]) },
  { name: "Satellite picture", asked: 34, until: "“Unavailable for now”", open: (r) => {
    if (!r.space) return r.model ? ["`space`, from tools/space.mjs"] : null;
    if (!r.model || files(r.model).length) return [];
    const { view, ...given } = r.space; // the view comes from `view3d`
    return JSON.stringify(given) === JSON.stringify(spaceOf(json(r.model), given.square)) ? [] : ["`space` again, because the model has changed"];
  } },
  { name: "Weather station", asked: 3, until: "“Unavailable for now” for the hours before now", open: (r) => (!r.station ? null : lacks(r.station, "source", "id", "name", "word", "m")) },
  { name: "Correction of the temperature", asked: 72, until: "the plain forecast", open: (r) => (!r.station ? null : !r.history ? (r.done.temperature ? [] : ["`history`, from tools/temperature.py"]) /* tested, and the plain forecast is right on average */ : [...lacks(r.history, "cells", "months", "endsAt", "reaches", "cloud", "wind", "first", "later", "keeps"), ...redo(r, "temperature", 72)]) },
  { name: "Resort’s own snow report", asked: 4, until: "no link", open: (r) => (r.report ? [] : null) },
];

/** Every part for every resort: { part, resort, open }. */
export const checked = (resorts = RESORTS) => resorts.flatMap((resort) => PARTS.map((part) => ({ part, resort, open: part.open(resort) })));
const words = ({ part, open }) => (open === null ? `no source yet. Until then: ${part.until}` : open.join("; "));

/** The checklist as a page of its own. */
export function page(resorts = RESORTS) {
  const all = checked(resorts), of = (part, resort) => all.find((c) => c.part === part && c.resort === resort), mark = ({ open }) => (open === null ? "no source yet" : open.length ? "to do" : "✓");
  return `# What each resort page still needs

Made by \`node tools/checklist.mjs --write\` from the resorts’ own files, so don’t change it by hand. Everything that is not listed here is shared: it is changed once and reaches every resort with the next release.

${resorts.map((resort) => {
    const open = all.filter((c) => c.resort === resort && c.open?.length !== 0);
    return `## ${resort.name}\n\n${open.length ? open.map((c) => `- [ ] **${c.part.name}** (asked in version ${c.part.asked}): ${words(c)}`).join("\n") : "Nothing is open."}`;
  }).join("\n\n")}

## All parts

“Asked in” is the version of the page that last needed something from each resort for this part.

| Part | Asked in | Done | To do | No source yet |
|---|---|---|---|---|
${PARTS.map((part) => { const marks = resorts.map((r) => mark(of(part, r))); return `| ${part.name} | ${part.asked} | ${["✓", "to do", "no source yet"].map((m) => marks.filter((o) => o === m).length).join(" | ")} |`; }).join("\n")}

## All resorts

| Resort | ${PARTS.map((part) => part.name).join(" | ")} |
|---|${PARTS.map(() => "---|").join("")}
${resorts.map((r) => `| ${r.name} | ${PARTS.map((part) => mark(of(part, r))).join(" | ")} |`).join("\n")}
`;
}

if (process.argv[1]?.endsWith("checklist.mjs")) {
  const [, , ask] = process.argv;
  if (ask === "--write") writeFileSync(new URL("docs/resort-checklist.md", root), page());
  else {
    const open = checked().filter((c) => c.open?.length !== 0 && c.part.asked >= (+ask || 0));
    console.log(open.map((c) => `${c.resort.name}: ${c.part.name} (version ${c.part.asked}): ${words(c)}`).join("\n") || "Nothing is open for any resort.");
  }
}
