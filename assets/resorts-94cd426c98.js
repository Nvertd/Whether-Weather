// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "./resort-316547a99e.js";
import hakubaCortina from "./resort-62bf13b331.js";
import hakubaGoryu from "./resort-b889f8cbb9.js";
import hakubaIwatake from "./resort-6a575853be.js";
import hakubaNorikura from "./resort-450da6f8f4.js";
import hakubaSanosaka from "./resort-026e6a394d.js";
import hakuba47 from "./resort-99b0652052.js";
import jiigatake from "./resort-a641f385bd.js";
import kashimayari from "./resort-0006924175.js";
import tsugaike from "./resort-52de84765d.js";
import giant from "./resort-45aa888f1c.js";
import hasuike from "./resort-84982ab857.js";
import higashidateyama from "./resort-37ea65e0e4.js";
import hoppoBunadaira from "./resort-8098370c49.js";
import ichinoseDiamond from "./resort-d9215398c2.js";
import ichinoseFamily from "./resort-4440d537d9.js";
import ichinoseYamanokami from "./resort-e9cf7562d0.js";
import kumanoyu from "./resort-97e0b700cd.js";
import maruike from "./resort-08604d9ac8.js";
import nishidateyama from "./resort-044df80880.js";
import okushigaKogen from "./resort-cce30deacb.js";
import shibutoge from "./resort-b8560bd9b1.js";
import sunValley from "./resort-0f439085a1.js";
import takamagaharaMammoth from "./resort-7c39d55722.js";
import tannenomoriOkojo from "./resort-5b2b74159c.js";
import terakoya from "./resort-a7506b9466.js";
import yakebitaiyama from "./resort-c484bdbe1d.js";
import yokoteyama from "./resort-340b8e2739.js";
// Mountains that several linked resorts share
import goryu47 from "./resort-dd34d64f47.js";
import cortinaNorikura from "./resort-86c478831e.js";
import shigaCentral from "./resort-266ff12637.js";
import yakebitaiyamaOkushiga from "./resort-e6bebeb6e4.js";
import yokoteyamaKumanoyu from "./resort-5cb5435f47.js";

/** What holds for a resort that doesn't say otherwise. */
const USUAL = {
  timezone: "Asia/Tokyo",
  seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
  seasonEnd: "06-30",
  view3d: { // the first view of the 3D model: `arrange` in js/mountain.js. Each resort has its own `turn`, found by tools/look.mjs. The tilt is the same for all, that of Happo One
    turn: 65, tilt: 11.5, wide: { zoom: 1, x: 0, y: 0 }, phone: { zoom: 1, x: 0, y: 0 },
    colors: { dark: { trees: "#062312", forest: "#32493c", runs: "#ffffff" }, light: { trees: "#0f2f1c", forest: "#396a4e", runs: "#eef5ff" } },
  },
};
/** Each has one model, view and satellite picture for all of its `members`. A chain of linked resorts that is too large for one model has several of these. */
export const SHARED = [goryu47, cortinaNorikura, shigaCentral, yakebitaiyamaOkushiga, yokoteyamaKumanoyu];
/** Fills in what is usual and what the resort shares with those that it is linked to (`linked`: the id of their mountain), and turns the satellite picture like the first view of the 3D model, on a shared mountain that of all its areas (`whole`): `view` points from the middle to the viewer, as east and south. */
export function complete(resort) {
  const { id: linked, model, space, view3d, done } = SHARED.find((m) => m.members.includes(resort.id)) ?? {};
  const all = { ...USUAL, ...(linked && { linked, model, space }), ...resort, view3d: { ...USUAL.view3d, ...view3d, ...(linked && { whole: view3d.turn }), ...resort.view3d }, done: { ...done, ...resort.done } }, turn = ((all.view3d.whole ?? all.view3d.turn) * Math.PI) / 180;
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
