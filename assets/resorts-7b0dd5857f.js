// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "./resort-d44cb54a5d.js";
import hakubaCortina from "./resort-440b735bf2.js";
import hakubaGoryu from "./resort-eb93f58f5a.js";
import hakubaIwatake from "./resort-06b89412b3.js";
import hakubaNorikura from "./resort-b5a39316bf.js";
import hakubaSanosaka from "./resort-5a7d16ad35.js";
import hakuba47 from "./resort-ebc4b94832.js";
import jiigatake from "./resort-9dee42c033.js";
import kashimayari from "./resort-1c5e8e74da.js";
import tsugaike from "./resort-d8af0d4d62.js";
import giant from "./resort-e39bf0ba52.js";
import hasuike from "./resort-1753aa59b6.js";
import higashidateyama from "./resort-2d8eed3612.js";
import hoppoBunadaira from "./resort-4c49643f7b.js";
import ichinoseDiamond from "./resort-435451225b.js";
import ichinoseFamily from "./resort-24bc57b345.js";
import ichinoseYamanokami from "./resort-a9a24e0756.js";
import kumanoyu from "./resort-ec0cd91092.js";
import maruike from "./resort-0d1196ce80.js";
import nishidateyama from "./resort-1fcdb93881.js";
import okushigaKogen from "./resort-5f3f3170db.js";
import shibutoge from "./resort-1c043c696b.js";
import sunValley from "./resort-550807b5b0.js";
import takamagaharaMammoth from "./resort-37cc0af7ce.js";
import tannenomoriOkojo from "./resort-3d11bbbc68.js";
import terakoya from "./resort-66987972fd.js";
import yakebitaiyama from "./resort-2a9c62012c.js";
import yokoteyama from "./resort-905e657449.js";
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
