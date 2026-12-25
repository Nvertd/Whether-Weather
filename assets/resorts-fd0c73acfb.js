// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "./resort-d44cb54a5d.js";
import hakubaCortina from "./resort-a8fda3f657.js";
import hakubaGoryu from "./resort-91039d6cb3.js";
import hakubaIwatake from "./resort-5f4f4e5345.js";
import hakubaNorikura from "./resort-edb5b7d0a6.js";
import hakubaSanosaka from "./resort-52de323058.js";
import hakuba47 from "./resort-011c0d9dcf.js";
import jiigatake from "./resort-867b7dbcc0.js";
import kashimayari from "./resort-ebbc4474b8.js";
import tsugaike from "./resort-67a154ef13.js";
import giant from "./resort-7c437465c1.js";
import hasuike from "./resort-7d404bcc0b.js";
import higashidateyama from "./resort-39ba15e878.js";
import hoppoBunadaira from "./resort-4757abe4a1.js";
import ichinoseDiamond from "./resort-d5c52ad1ec.js";
import ichinoseFamily from "./resort-48cf6ec7db.js";
import ichinoseYamanokami from "./resort-9eaeca71ba.js";
import kumanoyu from "./resort-4700fc07f2.js";
import maruike from "./resort-ab4e6aec1b.js";
import nishidateyama from "./resort-9fc6c7df7a.js";
import okushigaKogen from "./resort-1f1a8e566f.js";
import shibutoge from "./resort-3f0a2db7ce.js";
import sunValley from "./resort-57676b9a9a.js";
import takamagaharaMammoth from "./resort-37da050ce0.js";
import tannenomoriOkojo from "./resort-e1b1f25249.js";
import terakoya from "./resort-791c92cf4f.js";
import yakebitaiyama from "./resort-26c28e337f.js";
import yokoteyama from "./resort-001852987f.js";
// Mountains that several linked resorts share
import goryu47 from "./resort-209ce0d121.js";
import cortinaNorikura from "./resort-a0a51b5d4e.js";
import shigaCentral from "./resort-88f13c9b08.js";
import yakebitaiyamaOkushiga from "./resort-0ce2c7e8e2.js";
import yokoteyamaKumanoyu from "./resort-ccce1f1158.js";

/** What holds for a resort that doesn't say otherwise. */
const USUAL = {
  timezone: "Asia/Tokyo",
  seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
  seasonEnd: "06-30",
  view3d: { // the first view of the 3D model until one is set by hand: `arrange` in js/mountain.js
    turn: 65, tilt: 20, wide: { zoom: 1, x: 0, y: 0 }, phone: { zoom: 1, x: 0, y: 0 },
    colors: { dark: { trees: "#062312", forest: "#32493c", runs: "#ffffff" }, light: { trees: "#0f2f1c", forest: "#396a4e", runs: "#eef5ff" } },
  },
};
/** Each has one model, view and satellite picture for all of its `members`. A chain of linked resorts that is too large for one model has several of these. */
export const SHARED = [goryu47, cortinaNorikura, shigaCentral, yakebitaiyamaOkushiga, yokoteyamaKumanoyu];
/** Fills in what is usual and what the resort shares with those that it is linked to (`linked`: the id of their mountain), and turns the satellite picture like the first view of the 3D model: `view` points from the middle to the viewer, as east and south. */
export function complete(resort) {
  const { id: linked, model, pictures, space, view3d, done } = SHARED.find((m) => m.members.includes(resort.id)) ?? {};
  const all = { ...USUAL, ...(linked && { linked, model, pictures, space }), ...resort, view3d: { ...USUAL.view3d, ...view3d, ...resort.view3d }, done: { ...done, ...resort.done } }, turn = (all.view3d.turn * Math.PI) / 180;
  if (all.space) all.space = { ...all.space, view: [Math.sin(turn), -Math.cos(turn)].map((v) => +v.toFixed(3)) };
  return all;
}
/** The first one opens when nobody has chosen yet. The search shows them in this order. */
export const RESORTS = [
  happoOne,
  hakubaCortina, hakubaGoryu, hakubaIwatake, hakubaNorikura, hakubaSanosaka, hakuba47, jiigatake, kashimayari, tsugaike,
  giant, hasuike, higashidateyama, hoppoBunadaira, ichinoseDiamond, ichinoseFamily, ichinoseYamanokami, kumanoyu, maruike, nishidateyama,
  okushigaKogen, shibutoge, sunValley, takamagaharaMammoth, tannenomoriOkojo, terakoya, yakebitaiyama, yokoteyama,
].map(complete);

/** Other names of an area that the search finds. An area without any needs no entry here. */
export const AREAS = {
  "Hakuba Valley": "白馬バレー", "Shiga Kogen": "志賀高原", "Lake Shirakaba": "白樺湖 Shirakabako", Myoko: "妙高高原 Myoko Kogen", Madarao: "斑尾", Niseko: "ニセコ Niseko United",
  Sapporo: "札幌", Yuzawa: "越後湯沢 Echigo-Yuzawa", Minamiuonuma: "南魚沼", "Sugadaira Kogen": "菅平高原", Gujo: "郡上", Katashina: "片品", Minakami: "みなかみ", Tsumagoi: "嬬恋",
  Bandai: "磐梯 裏磐梯 Urabandai", Minamiaizu: "南会津 会津高原 Aizu Kogen", Itoigawa: "糸魚川", "Kita-Shiga": "北志賀",
};
