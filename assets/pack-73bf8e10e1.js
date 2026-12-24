// Reads the packed mountain and ground files that tools/pack.mjs writes. They hold small whole numbers, mostly the
// step from one value to the next, because those shrink far more on their way through the network than plain coordinates.

/** A packed file, from its place or from a data address. */
export async function load(url) {
  if (url.startsWith("data:")) return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0))));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The file answered ${res.status}`);
  return res.json();
}

/** Adds up steps: the values of `n` columns that follow one another, each starting from 0. */
function sums(steps, n) {
  const long = steps.length / n, out = Array.from({ length: n }, () => new Float64Array(long));
  for (let c = 0, k = 0; c < n; c++) for (let i = 0, at = 0; i < long; i++) out[c][i] = at += steps[k++];
  return out;
}
/** Corners of triangles. Each number is how far a corner lies behind the newest one so far, and 0 is a new one. */
function corners(back) {
  const out = new Uint16Array(back.length), long = back.length / 3;
  let newest = 0;
  for (let i = 0; i < long; i++) for (let c = 0; c < 3; c++) {
    const b = back[c * long + i];
    out[i * 3 + c] = newest - b;
    if (!b) newest++;
  }
  return out;
}
/** Every tree is a pyramid with four sides: its foot (x, y, z), its height, how wide it is and how far it is turned. */
function trees({ foot, height, wide, turn, turns }, scale) {
  const [x, z, y] = sums(foot, 3), n = height.length, position = new Float32Array(n * 15), index = new Uint16Array(n * 12);
  for (let i = 0; i < n; i++) {
    const p = i * 5, h = height[i], r = wide[i] / scale, cx = x[i] / scale, cy = y[i] / scale, cz = z[i] / scale;
    position.set([cx, cy + h, cz], p * 3);
    for (let k = 0; k < 4; k++) {
      const a = (turn[i] / turns + k / 2) * Math.PI;
      position.set([cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r], (p + 1 + k) * 3);
      index.set([p, p + 1 + ((k + 1) % 4), p + 1 + k], i * 12 + k * 3);
    }
  }
  return { position, index };
}

/** The mountain as { asset, parts }, each part with its name, extras, color, position (Float32Array) and index (Uint16Array). */
export function readModel({ asset, scale, parts }) {
  return { asset, parts: parts.map(({ at, tri, trees: wood, ...part }) => {
    if (wood) return { ...part, ...trees(wood, scale) };
    const [x, y, z] = sums(at, 3), position = new Float32Array(at.length);
    for (let i = 0; i < x.length; i++) position.set([x[i] / scale, y[i] / scale, z[i] / scale], i * 3);
    return { ...part, position, index: corners(tri) };
  }) };
}
/** One grid of heights in metres, from what each differs from the plane through its three neighbors. */
export function readGrid({ nx, nz, unit, data }) {
  const h = new Float32Array(nx * nz);
  for (let i = 0; i < h.length; i++) {
    const west = i % nx ? h[i - 1] : 0, north = i >= nx ? h[i - nx] : 0, corner = i % nx && i >= nx ? h[i - nx - 1] : 0;
    h[i] = data[i] * unit + west + north - corner;
  }
  return h;
}
