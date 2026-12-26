// The resorts that can be opened. The page starts with a short list, js/list.js, and loads the rest of a resort only when it opens. Add a resort: docs/new-resort.md.
import { LIST, FILES, MOUNTAINS } from "./list-46ace2b07a.js";
import { named } from "./places-43f5709c4c.js";

/** What holds for a resort that doesn't say otherwise. */
const USUAL = {
  timezone: "Asia/Tokyo",
  seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
  seasonEnd: "06-30",
  view3d: { // the first view of the 3D model: `arrange` in js/mountain.js. Each resort has its own `turn` and `tilt`, found by tools/look.mjs; these are only for one without
    turn: 65, tilt: 11.5, wide: { zoom: 1, x: 0, y: 0 }, phone: { zoom: 1, x: 0, y: 0 },
    colors: { dark: { trees: "#062312", forest: "#32493c", runs: "#ffffff" }, light: { trees: "#0f2f1c", forest: "#396a4e", runs: "#eef5ff" } },
  },
};
/** Fills in what is usual and what the resort shares with those that it is linked to (`mountain`: the file of the one it is on), and turns the satellite picture like the first view of the 3D model, on a shared mountain that of all its areas (`whole`, which also has the place of their wind arrow): `view` points from the middle to the viewer, as east and south. */
export function complete(resort, mountain = null) {
  const { id: linked, model, space, view3d, done } = mountain ?? {};
  const all = { ...USUAL, ...(linked && { linked, model, space }), ...resort, view3d: { ...USUAL.view3d, ...view3d, ...(linked && { whole: { turn: view3d.turn, tilt: view3d.tilt ?? USUAL.view3d.tilt, wind: view3d.wind } }), ...resort.view3d }, done: { ...done, ...resort.done } }, turn = ((all.view3d.whole ?? all.view3d).turn * Math.PI) / 180;
  if (all.space) all.space = { ...all.space, view: [Math.sin(turn), -Math.cos(turn)].map((v) => +v.toFixed(3)) };
  return all;
}
/** All of them with what the search and the map show: id, name, place, area, where, and the mountain that linked ones share. The first one opens when nobody has chosen yet. The search shows them in this order. */
export const RESORTS = LIST.map((r) => named(r));

const opened = new Map(); // id: the promise of its files, which load once
/** Everything about a resort. Rejects when its files can't be loaded, and then the next call tries again. */
export function openResort(id) {
  if (!opened.has(id)) {
    const { linked } = LIST.find((r) => r.id === id);
    const all = Promise.all([FILES[id](), linked && MOUNTAINS[linked]()]).then(([own, mountain]) => named(complete(own.default, mountain?.default)));
    all.catch(() => opened.delete(id));
    opened.set(id, all);
  }
  return opened.get(id);
}
