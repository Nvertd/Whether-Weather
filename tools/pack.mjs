// Makes the small files that the page loads from the full ones:
//   node tools/pack.mjs models/source/happo-one.glb models/source/happo-one-ground.json models
// js/pack.js reads them.
import { readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const SCALE = 4; // steps in a metre, so a corner moves by 0.13 m at most
const TURNS = 16, UNIT = 0.5; // directions a tree can face in half a circle, and metres in a step of the ground's height
const [glb, ground, out] = process.argv.slice(2);

/* The mountain */
const file = readFileSync(glb), long = file.readUInt32LE(12), gltf = JSON.parse(file.subarray(20, 20 + long).toString()), body = file.subarray(28 + long);
const SIZE = { SCALAR: 1, VEC3: 3 }, KIND = { 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function values(n) {
  const a = gltf.accessors[n], v = gltf.bufferViews[a.bufferView], from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), Kind = KIND[a.componentType];
  return new Kind(Uint8Array.from(body.subarray(from, from + a.count * SIZE[a.type] * Kind.BYTES_PER_ELEMENT)).buffer);
}
const steps = (list) => list.map((v, i) => v - (i ? list[i - 1] : 0));

/** Puts triangles next to their neighbors and numbers the corners as they come up, which makes the steps small. */
function inOrder(position, index) {
  const edges = new Map(), count = index.length / 3, corner = (t, k) => index[t * 3 + (k % 3)];
  const edge = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
  for (let t = 0; t < count; t++) for (let k = 0; k < 3; k++) {
    const e = edge(corner(t, k), corner(t, k + 1));
    if (!edges.has(e)) edges.set(e, []);
    edges.get(e).push(t);
  }
  const done = new Uint8Array(count), number = new Map(), order = [], back = [[], [], []];
  for (let first = 0; first < count; first++) {
    if (done[first]) continue;
    done[first] = 1;
    const queue = [first];
    for (let q = 0; q < queue.length; q++) { // the list grows while it is read
      const t = queue[q], known = [0, 1, 2].map((k) => number.get(corner(t, k)) ?? Infinity), turn = known.indexOf(Math.min(...known));
      for (let k = 0; k < 3; k++) {
        const v = corner(t, turn + k), at = number.get(v) ?? order.length;
        back[k].push(order.length - at);
        if (at === order.length) { number.set(v, at); order.push(v); }
      }
      for (let k = 0; k < 3; k++) for (const next of edges.get(edge(corner(t, turn + k), corner(t, turn + k + 1)))) if (!done[next]) { done[next] = 1; queue.push(next); }
    }
  }
  return { at: [0, 1, 2].flatMap((c) => steps(order.map((v) => Math.round(position[v * 3 + c] * SCALE)))), tri: back.flat() };
}
/** Trees are five corners each, the tip first. Sorted in rows, up and down in turn. */
function forest(p) {
  const list = [];
  for (let i = 0; i < p.length; i += 15) {
    const x = p[i], z = p[i + 2], y = p[i + 4], dx = p[i + 3] - x, dz = p[i + 5] - z;
    list.push({ x, y, z, h: p[i + 1] - y, r: Math.hypot(dx, dz), a: Math.atan2(dz, dx) / Math.PI });
  }
  const row = (t) => Math.floor(t.z / 40);
  list.sort((a, b) => row(a) - row(b) || (row(a) % 2 ? b.x - a.x : a.x - b.x));
  return { foot: ["x", "z", "y"].flatMap((k) => steps(list.map((t) => Math.round(t[k] * SCALE)))), height: list.map((t) => Math.round(t.h)), wide: list.map((t) => Math.round(t.r * 2) * (SCALE / 2)),
    turn: list.map((t) => ((Math.round(t.a * TURNS) % (TURNS / 2)) + TURNS / 2) % (TURNS / 2)), turns: TURNS };
}
const { version, ...asset } = gltf.asset;
const parts = gltf.nodes.filter((n) => n.mesh != null).map(({ name, mesh, extras }) => {
  const [{ attributes, indices, material }] = gltf.meshes[mesh].primitives, m = gltf.materials[material], position = values(attributes.POSITION);
  return { name, extras, color: m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map((v) => +v.toFixed(5)), double: m.doubleSided || undefined,
    ...(name === "trees" ? { trees: forest(position) } : inOrder(position, values(indices))) };
});
writeFileSync(join(out, basename(glb).replace(/glb$/, "json")), JSON.stringify({ about: "Made by tools/pack.mjs, read by js/pack.js", asset, scale: SCALE, parts }));

/* The ground around it */
const { grids, units, ...rest } = JSON.parse(readFileSync(ground));
const packed = grids.map(({ data, ...grid }) => {
  const h = new Uint16Array(Uint8Array.from(Buffer.from(data, "base64")).buffer), { nx } = grid, at = (i) => Math.round(h[i] / 10 / UNIT);
  return { ...grid, unit: UNIT, data: Array.from(h, (_, i) => at(i) - (i % nx ? at(i - 1) : 0) - (i >= nx ? at(i - nx) : 0) + (i % nx && i >= nx ? at(i - nx - 1) : 0)) };
});
writeFileSync(join(out, basename(ground)), JSON.stringify({ ...rest, units: "x east, z south, in metres from the origin; heights are true altitudes, packed by tools/pack.mjs", grids: packed }));
