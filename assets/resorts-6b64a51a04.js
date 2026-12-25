// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "./resort-d44cb54a5d.js";
import hakubaCortina from "./resort-bd521c3d76.js";
import hakubaGoryu from "./resort-1a92649863.js";
import hakubaIwatake from "./resort-5f4f4e5345.js";
import hakubaNorikura from "./resort-5212c892c4.js";
import hakubaSanosaka from "./resort-52de323058.js";
import hakuba47 from "./resort-4b92308711.js";
import jiigatake from "./resort-867b7dbcc0.js";
import kashimayari from "./resort-ebbc4474b8.js";
import tsugaike from "./resort-67a154ef13.js";
import giant from "./resort-1936a25872.js";
import hasuike from "./resort-cc01c2e565.js";
import higashidateyama from "./resort-a22f522842.js";
import hoppoBunadaira from "./resort-8863b37b52.js";
import ichinoseDiamond from "./resort-48851574cb.js";
import ichinoseFamily from "./resort-0eb5fc1aa6.js";
import ichinoseYamanokami from "./resort-cb0007631e.js";
import kumanoyu from "./resort-0e923dce32.js";
import maruike from "./resort-36dcc3a3c6.js";
import nishidateyama from "./resort-8f52fb6202.js";
import okushigaKogen from "./resort-438faad0af.js";
import shibutoge from "./resort-35eaf6ed8f.js";
import sunValley from "./resort-4a0d434247.js";
import takamagaharaMammoth from "./resort-5f01cd4e6a.js";
import tannenomoriOkojo from "./resort-94ad4f6558.js";
import terakoya from "./resort-160533d703.js";
import yakebitaiyama from "./resort-f68618fd8e.js";
import yokoteyama from "./resort-a32b53fa4f.js";
// Mountains that several linked resorts share
import goryu47 from "./resort-644ba58e26.js";
import cortinaNorikura from "./resort-4ad4a11218.js";
import shigaCentral from "./resort-1fc00435ef.js";
import yakebitaiyamaOkushiga from "./resort-03ef0e6433.js";
import yokoteyamaKumanoyu from "./resort-d44f40d27c.js";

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
  const { id: linked, model, space, view3d, done } = SHARED.find((m) => m.members.includes(resort.id)) ?? {};
  const all = { ...USUAL, ...(linked && { linked, model, space }), ...resort, view3d: { ...USUAL.view3d, ...view3d, ...resort.view3d }, done: { ...done, ...resort.done } }, turn = (all.view3d.turn * Math.PI) / 180;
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
