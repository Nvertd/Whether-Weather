// Every resort of the page, and what all of them share. Add a resort: docs/new-resort.md.
import happoOne from "../resorts/happo-one/resort.js";

/** What holds for a resort that doesn't say otherwise. */
const USUAL = {
  timezone: "Asia/Tokyo",
  seasonStart: "11-01", // the snowpack estimate starts from bare ground on this day
  seasonEnd: "06-30",
  view3d: { turn: 65, tilt: 20 }, // the first view of the 3D model until one is set by hand, in degrees: `arrange` in js/mountain.js
};
/** Fills in what is usual, and turns the satellite picture like the first view of the 3D model: `view` points from the middle to the viewer, as east and south. */
export function complete(resort) {
  const all = { ...USUAL, ...resort }, turn = (all.view3d.turn * Math.PI) / 180;
  if (all.space) all.space = { ...all.space, view: [Math.sin(turn), -Math.cos(turn)].map((v) => +v.toFixed(3)) };
  return all;
}
/** The first one opens when nobody has chosen yet. */
export const RESORTS = [happoOne].map(complete);

/** Other names of an area that the search finds. An area without any needs no entry here. */
export const AREAS = {
  "Hakuba Valley": "白馬バレー", "Shiga Kogen": "志賀高原", "Lake Shirakaba": "白樺湖 Shirakabako", Myoko: "妙高高原 Myoko Kogen", Madarao: "斑尾", Niseko: "ニセコ Niseko United",
  Sapporo: "札幌", Yuzawa: "越後湯沢 Echigo-Yuzawa", Minamiuonuma: "南魚沼", "Sugadaira Kogen": "菅平高原", Gujo: "郡上", Katashina: "片品", Minakami: "みなかみ", Tsumagoi: "嬬恋",
  Bandai: "磐梯 裏磐梯 Urabandai", Minamiaizu: "南会津 会津高原 Aizu Kogen", Itoigawa: "糸魚川", "Kita-Shiga": "北志賀",
};
