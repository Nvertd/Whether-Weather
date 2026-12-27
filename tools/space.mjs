// Prints `space` of a resort, the frame of its satellite picture, from its 3D model:
//   node tools/space.mjs happo-one 54STF      without a map square it takes the one around the resort
// `edge` is where the model is cut off, seen from above: pairs of meters from its origin, east and south, all in one list. Corners that matter less than 6 m are left out.
import { readFileSync } from "node:fs";
import { readModel } from "../js/pack.js";
import { utm } from "../js/satellite.js";

/** The longest closed way along edges that only one triangle has. */
function edgeOf(model, slack = 6) {
  const { position, index } = readModel(model).parts.find((p) => p.name === "terrain"), key = (v) => `${position[v * 3]},${position[v * 3 + 2]}`;
  const next = new Map(), once = new Map();
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = key(index[i + k]), b = key(index[i + ((k + 1) % 3)]);
    if (once.has(`${b} ${a}`)) once.delete(`${b} ${a}`); else once.set(`${a} ${b}`, [a, b]);
  }
  for (const [a, b] of once.values()) next.set(a, b);
  let best = [];
  while (next.size) {
    const way = [], [start] = next.keys();
    for (let at = start; next.has(at);) { way.push(at.split(",").map(Number)); const to = next.get(at); next.delete(at); at = to; }
    if (way.length > best.length) best = way;
  }
  /** Keeps the corner farthest from the straight line between two others, for as long as it is far enough. */
  const thin = (list) => {
    const [a, b] = [list[0], list.at(-1)], dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz);
    let far = 0, at = 0;
    list.forEach((p, i) => { const d = long ? Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / long : Math.hypot(p[0] - a[0], p[1] - a[1]); if (d > far) { far = d; at = i; } });
    return far > slack ? [...thin(list.slice(0, at + 1)), ...thin(list.slice(at)).slice(1)] : [a, b];
  };
  return thin([...best, best[0]]).slice(0, -1).map((p) => p.map(Math.round));
}
/** The satellite's map square around a place. Squares overlap: when the pictures of this one often miss the resort, take a neighbor, as Happo One does. */
function squareOf([lat, lon]) {
  const zone = Math.floor((lon + 180) / 6) + 1, [e, n] = utm(lat, lon, zone);
  return `${zone}${"CDEFGHJKLMNPQRSTUVWXX"[Math.floor((lat + 80) / 8)]}${"ABCDEFGHJKLMNPQRSTUVWXYZ"[((zone - 1) % 3) * 8 + Math.floor(e / 1e5) - 1]}${"ABCDEFGHJKLMNPQRSTUV"[(Math.floor(n / 1e5) + (zone % 2 ? 0 : 5)) % 20]}`;
}
export function spaceOf(model, square) {
  const { origin_lat_lon: origin, meters_per_degree_lat_lon: perDegree } = model.asset.extras;
  return { square: square ?? squareOf(origin), origin, perDegree: perDegree.map((v) => +v.toFixed(2)), edge: edgeOf(model).flat() };
}
if (process.argv[1]?.endsWith("space.mjs")) {
  const { square, origin, perDegree, edge } = spaceOf(JSON.parse(readFileSync(new URL(`../resorts/${process.argv[2]}/model.json`, import.meta.url))), process.argv[3]);
  console.log(`  space: {\n    square: "${square}", origin: [${origin.join(", ")}], perDegree: [${perDegree.join(", ")}],\n    edge: [${edge.join(", ")}],\n  },`);
}
