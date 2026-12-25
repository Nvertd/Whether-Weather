// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "../resorts/happo-one/resort.js";
import hakubaCortina from "../resorts/hakuba-cortina/resort.js";
import hakubaGoryu from "../resorts/hakuba-goryu/resort.js";
import hakubaIwatake from "../resorts/hakuba-iwatake/resort.js";
import hakubaNorikura from "../resorts/hakuba-norikura/resort.js";
import hakubaSanosaka from "../resorts/hakuba-sanosaka/resort.js";
import hakuba47 from "../resorts/hakuba47/resort.js";
import jiigatake from "../resorts/jiigatake/resort.js";
import kashimayari from "../resorts/kashimayari/resort.js";
import tsugaike from "../resorts/tsugaike/resort.js";
import giant from "../resorts/giant/resort.js";
import hasuike from "../resorts/hasuike/resort.js";
import higashidateyama from "../resorts/higashidateyama/resort.js";
import hoppoBunadaira from "../resorts/hoppo-bunadaira/resort.js";
import ichinoseDiamond from "../resorts/ichinose-diamond/resort.js";
import ichinoseFamily from "../resorts/ichinose-family/resort.js";
import ichinoseYamanokami from "../resorts/ichinose-yamanokami/resort.js";
import kumanoyu from "../resorts/kumanoyu/resort.js";
import maruike from "../resorts/maruike/resort.js";
import nishidateyama from "../resorts/nishidateyama/resort.js";
import okushigaKogen from "../resorts/okushiga-kogen/resort.js";
import shibutoge from "../resorts/shibutoge/resort.js";
import sunValley from "../resorts/sun-valley/resort.js";
import takamagaharaMammoth from "../resorts/takamagahara-mammoth/resort.js";
import tannenomoriOkojo from "../resorts/tannenomori-okojo/resort.js";
import terakoya from "../resorts/terakoya/resort.js";
import yakebitaiyama from "../resorts/yakebitaiyama/resort.js";
import yokoteyama from "../resorts/yokoteyama/resort.js";
import { areaIn, areaNames, named } from "./places.js";
// Mountains that several linked resorts share
import goryu47 from "../resorts/goryu-47/resort.js";
import cortinaNorikura from "../resorts/cortina-norikura/resort.js";
import shigaCentral from "../resorts/shiga-central/resort.js";
import yakebitaiyamaOkushiga from "../resorts/yakebitaiyama-okushiga/resort.js";
import yokoteyamaKumanoyu from "../resorts/yokoteyama-kumanoyu/resort.js";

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
