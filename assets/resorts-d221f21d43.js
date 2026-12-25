// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "./resort-cb904d799f.js";
import hakubaCortina from "./resort-b1951425b5.js";
import hakubaGoryu from "./resort-423d07528f.js";
import hakubaIwatake from "./resort-993f067462.js";
import hakubaNorikura from "./resort-3368ee1fb5.js";
import hakubaSanosaka from "./resort-34019ae53c.js";
import hakuba47 from "./resort-037090b601.js";
import jiigatake from "./resort-321fbb414b.js";
import kashimayari from "./resort-fc13d0343b.js";
import tsugaike from "./resort-aaf4eaa0e7.js";
import giant from "./resort-b5198b50a9.js";
import hasuike from "./resort-b9f5bf560f.js";
import higashidateyama from "./resort-01da363b67.js";
import hoppoBunadaira from "./resort-6d7e7a5caa.js";
import ichinoseDiamond from "./resort-fa5c804872.js";
import ichinoseFamily from "./resort-9276db10ac.js";
import ichinoseYamanokami from "./resort-0e342791de.js";
import kumanoyu from "./resort-f639538c32.js";
import maruike from "./resort-1ad08a8d9b.js";
import nishidateyama from "./resort-04a4989f32.js";
import okushigaKogen from "./resort-e87012f279.js";
import shibutoge from "./resort-85e1f77619.js";
import sunValley from "./resort-d82d94f779.js";
import takamagaharaMammoth from "./resort-72ee84a985.js";
import tannenomoriOkojo from "./resort-4645233134.js";
import terakoya from "./resort-1b686100ce.js";
import yakebitaiyama from "./resort-ef416a8aac.js";
import yokoteyama from "./resort-2bcfd2f521.js";
import { areaIn, areaNames, named } from "./places-10f60a1135.js";
// Mountains that several linked resorts share
import goryu47 from "./resort-f0684c3b04.js";
import cortinaNorikura from "./resort-0870e478db.js";
import shigaCentral from "./resort-59444b8dbf.js";
import yakebitaiyamaOkushiga from "./resort-d3925f1627.js";
import yokoteyamaKumanoyu from "./resort-24fcb38078.js";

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
/** Each has one model, view and satellite picture for all of its `members`. A chain of linked resorts that is too large for one model has several of these. */
export const SHARED = [goryu47, cortinaNorikura, shigaCentral, yakebitaiyamaOkushiga, yokoteyamaKumanoyu];
/** Fills in what is usual and what the resort shares with those that it is linked to (`linked`: the id of their mountain), and turns the satellite picture like the first view of the 3D model, on a shared mountain that of all its areas (`whole`, which also has the place of their wind arrow): `view` points from the middle to the viewer, as east and south. */
export function complete(resort) {
  const { id: linked, model, space, view3d, done } = SHARED.find((m) => m.members.includes(resort.id)) ?? {};
  const all = { ...USUAL, ...(linked && { linked, model, space }), ...resort, view3d: { ...USUAL.view3d, ...view3d, ...(linked && { whole: { turn: view3d.turn, tilt: view3d.tilt ?? USUAL.view3d.tilt, wind: view3d.wind } }), ...resort.view3d }, done: { ...done, ...resort.done } }, turn = ((all.view3d.whole ?? all.view3d).turn * Math.PI) / 180;
  if (all.space) all.space = { ...all.space, view: [Math.sin(turn), -Math.cos(turn)].map((v) => +v.toFixed(3)) };
  return all;
}
/** The first one opens when nobody has chosen yet. The search shows them in this order. */
export const RESORTS = [
  happoOne,
  hakubaCortina, hakubaGoryu, hakubaIwatake, hakubaNorikura, hakubaSanosaka, hakuba47, jiigatake, kashimayari, tsugaike,
  giant, hasuike, higashidateyama, hoppoBunadaira, ichinoseDiamond, ichinoseFamily, ichinoseYamanokami, kumanoyu, maruike, nishidateyama,
  okushigaKogen, shibutoge, sunValley, takamagaharaMammoth, tannenomoriOkojo, terakoya, yakebitaiyama, yokoteyama,
].map(complete).map((r) => named(r));

/** Other names of an area that the search finds. An area without any needs no entry here. */
export const AREAS = Object.fromEntries(Object.entries({
  "Hakuba Valley": "白馬バレー", "Shiga Kogen": "志賀高原", "Lake Shirakaba": "白樺湖 Shirakabako", Myoko: "妙高高原 Myoko Kogen", Madarao: "斑尾", Niseko: "ニセコ Niseko United",
  Sapporo: "札幌", Yuzawa: "越後湯沢 Echigo-Yuzawa", Minamiuonuma: "南魚沼", "Sugadaira Kogen": "菅平高原", Gujo: "郡上", Katashina: "片品", Minakami: "みなかみ", Tsumagoi: "嬬恋",
  Bandai: "磐梯 裏磐梯 Urabandai", Minamiaizu: "南会津 会津高原 Aizu Kogen", Itoigawa: "糸魚川", "Kita-Shiga": "北志賀",
}).map(([area, more]) => [areaIn(area), `${areaNames(area)} ${more}`]));
