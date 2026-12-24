import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { readModel, readGrid } from "../js/pack.js";

const file = (name) => fs.readFileSync(new URL(`../models/${name}`, import.meta.url));
const glb = file("source/happo-one.glb"), long = glb.readUInt32LE(12), gltf = JSON.parse(glb.subarray(20, 20 + long).toString());
const { parts, asset } = readModel(JSON.parse(file("happo-one.json")));
function full(name) { // the corners of all triangles in the source
  const { attributes, indices } = gltf.meshes[gltf.nodes.find((n) => n.name === name).mesh].primitives[0];
  const from = (n) => { const a = gltf.accessors[n]; return [28 + long + (gltf.bufferViews[a.bufferView].byteOffset ?? 0) + (a.byteOffset ?? 0), a.count]; };
  const [p] = from(attributes.POSITION), [t, count] = from(indices);
  return Array.from({ length: count }, (_, i) => { const v = glb.readUInt16LE(t + i * 2); return [0, 4, 8].map((k) => glb.readFloatLE(p + v * 12 + k)); });
}
/** Triangles by a rough place, each as its area vector, which also tells the side it faces. */
const facing = (points) => {
  const total = [0, 0, 0];
  for (let i = 0; i < points.length; i += 3) {
    const [a, b, c] = points.slice(i, i + 3), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    total[0] += u[1] * w[2] - u[2] * w[1]; total[1] += u[2] * w[0] - u[0] * w[2]; total[2] += u[0] * w[1] - u[1] * w[0];
  }
  return total;
};
test("the packed mountain has the source's parts, triangles and shape", () => {
  assert.deepEqual(parts.map((p) => p.name), gltf.nodes.map((n) => n.name));
  assert.equal(asset.copyright, gltf.asset.copyright);
  for (const part of parts) {
    const was = full(part.name), is = Array.from(part.index, (v) => Array.from(part.position.subarray(v * 3, v * 3 + 3)));
    assert.equal(is.length, was.length, part.name);
    for (let k = 0; k < 3; k++) for (const pick of [Math.min, Math.max]) {
      const [a, b] = [was, is].map((list) => list.reduce((m, p) => pick(m, p[k]), pick === Math.min ? Infinity : -Infinity));
      assert.ok(Math.abs(a - b) < (part.name === "trees" ? 4 : 0.2), `${part.name} ${k}: ${a} became ${b}`);
    }
    const [a, b] = [facing(was), facing(is)], size = Math.hypot(...a);
    assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) < Math.max(size * 0.03, 3000), `${part.name} faces ${a}, became ${b}`);
  }
});
test("the packed ground is within 0.25 m of the source", () => {
  const was = JSON.parse(file("source/happo-one-ground.json")).grids;
  JSON.parse(file("happo-one-ground.json")).grids.forEach((grid, n) => {
    const h = readGrid(grid), full = new Uint16Array(Uint8Array.from(Buffer.from(was[n].data, "base64")).buffer);
    assert.equal(h.length, full.length);
    assert.ok(h.every((v, i) => Math.abs(v - full[i] / 10) <= 0.2501));
  });
});
