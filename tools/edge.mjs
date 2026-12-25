// Prints where the 3D model of a resort is cut off, seen from above, for `space.edge` in js/resorts.js:
//   node tools/edge.mjs models/happo-one.json
// Pairs of meters from the model's origin, east and south, all in one list. Corners that matter less than 6 m are left out.
import { readFileSync } from "node:fs";
import { readModel } from "../js/pack.js";

/** The longest closed way along edges that only one triangle has. */
export function edgeOf(model, slack = 6) {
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
if (import.meta.main ?? process.argv[1]?.endsWith("edge.mjs")) console.log(edgeOf(JSON.parse(readFileSync(process.argv[2]))).flat().join(", "));
