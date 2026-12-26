// The newest picture of the resort from space: Sentinel-2, about every 2 to 5 days, 10 m for each dot.
// Earth Search lists the pictures. The pictures lie in Amazon's open data as files whose parts can be read alone
// (cloud optimized GeoTIFF), so the page reads only the squares of 10 × 10 km that hold the resort, once for red, green and blue.
// That is about 5 MB for each picture, so a job on GitHub makes small finished files of them (tools/pictures.mjs), and the page takes those.
// It reads the squares itself only when there are none.
// The ready-made color picture of each date is no use here: snow in the sun is plain white in it.
const LIST = "https://earth-search.aws.element84.com/v1/search";
const FILES = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs";
export const CLOUDY = 70; // percent of cloud cover from which a picture counts as covered
const HEAD = 16384; // the first bytes of a file hold the places of all its parts

/** Meters east and north in a UTM zone (WGS 84, northern half). */
export function utm(lat, lon, zone) {
  const e2 = 0.00669437999014, k = 0.9996, rad = Math.PI / 180, p = lat * rad, ep = e2 / (1 - e2);
  const N = 6378137 / Math.sqrt(1 - e2 * Math.sin(p) ** 2), T = Math.tan(p) ** 2, C = ep * Math.cos(p) ** 2;
  const A = (lon - (zone * 6 - 183)) * rad * Math.cos(p);
  const M = 6378137 * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p)
    + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p));
  return [500000 + k * N * (A + (1 - T + C) * A ** 3 / 6), k * (M + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24))];
}

/** The sizes in a GeoTIFF, finest first: width, side of a tile, and the place and length of each tile. */
export function levels(buffer) {
  const v = new DataView(buffer), out = [];
  if (v.getUint32(0, true) !== 0x2a4949) throw new Error("not the kind of picture file expected");
  for (let at = v.getUint32(4, true); at && at + 2 < buffer.byteLength;) {
    const n = v.getUint16(at, true), tags = {};
    for (let i = 0; i < n; i++) {
      const p = at + 2 + i * 12, type = v.getUint16(p + 2, true), count = v.getUint32(p + 4, true), size = type === 3 ? 2 : 4;
      const from = count * size > 4 ? v.getUint32(p + 8, true) : p + 8;
      tags[v.getUint16(p, true)] = (i2 = 0) => (type === 3 ? v.getUint16(from + i2 * 2, true) : v.getUint32(from + i2 * 4, true));
    }
    if (tags[322]) {
      if (tags[259]() !== 8 || tags[317]?.() !== 2 || tags[258]() !== 16) throw new Error("the picture is packed in an unknown way");
      out.push({ width: tags[256](), side: tags[322](), place: tags[324], length: tags[325] });
    }
    at = v.getUint32(at + 2 + n * 12, true);
  }
  return out;
}

/** Each row of a tile holds steps from one dot to the next. This turns them back into values, in place. */
export function unstep(values, side) {
  for (let i = 0; i < values.length; i++) if (i % side) values[i] += values[i - 1];
  return values;
}

async function bytes(url, from, count) {
  const res = await fetch(url, { headers: { Range: `bytes=${from}-${from + count - 1}` } });
  if (res.status !== 206) throw new Error(`the picture store answered ${res.status}`);
  return res;
}

/** One color of the area: width × height values, 10,000 for full brightness. `level` 0 is 10 m a dot, 1 is 20 m. */
async function band(url, level, box) {
  const all = levels(await (await bytes(url, 0, HEAD)).arrayBuffer()), { width, side, place, length } = all[level];
  const s = 2 ** level, x0 = Math.round(box.x / s), y0 = Math.round(box.y / s), w = box.w / s, h = box.h / s, across = Math.ceil(width / side);
  const out = new Uint16Array(w * h), jobs = [];
  for (let ty = Math.floor(y0 / side); ty * side < y0 + h; ty++) for (let tx = Math.floor(x0 / side); tx * side < x0 + w; tx++) {
    jobs.push((async () => {
      const i = ty * across + tx;
      if (!length(i)) return; // nothing was seen there
      const res = await bytes(url, place(i), length(i));
      const tile = unstep(new Uint16Array(await new Response(res.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()), side);
      const left = Math.max(x0, tx * side), right = Math.min(x0 + w, (tx + 1) * side);
      for (let y = Math.max(y0, ty * side); y < Math.min(y0 + h, (ty + 1) * side); y++) {
        const row = (y - ty * side) * side - tx * side;
        out.set(tile.subarray(row + left, row + right), (y - y0) * w + left - x0);
      }
    })());
  }
  await Promise.all(jobs);
  return out;
}

/** Brightness on screen, 0 to 255. Sunlit snow reaches 1.2, so the top is set above 1 to keep its shape visible. */
export const tone = (value) => 255 * Math.min(1, Math.max(0, (value / 1e4 - 0.02) / 1.23)) ** (1 / 1.4);

/** The west and north edge of a map square like "54STF" in meters, as the satellite's files have them: on whole dots of 60 m. `lat` is a latitude near it, because the letters repeat every 2,000 km. */
export function cornerOf(square, lat) {
  const zone = +square.slice(0, 2), column = "ABCDEFGHJKLMNPQRSTUVWXYZ".indexOf(square[3]) % 8, row = "ABCDEFGHJKLMNPQRSTUV".indexOf(square[4]) - (zone % 2 ? 0 : 5);
  const near = utm(lat, zone * 6 - 183, zone)[1] / 1e5, top = row + 1 + 20 * Math.round((near - row - 0.5) / 20);
  return [Math.floor(((column + 1) * 1e5) / 60) * 60, Math.ceil((top * 1e5) / 60) * 60];
}

/** The newest pictures of the map square, newest first, all or only those with less cloud cover than `most` percent. */
async function list(square, most) {
  const res = await fetch(LIST, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      collections: ["sentinel-2-l2a"], query: { "grid:code": { eq: `MGRS-${square}` }, ...(most && { "eo:cloud_cover": { lt: most } }) }, limit: 6, sortby: [{ field: "properties.datetime", direction: "desc" }],
      fields: { include: ["id", "properties.datetime", "properties.eo:cloud_cover", "properties.earthsearch:boa_offset_applied"], exclude: ["assets", "links", "geometry", "bbox"] },
    }),
  });
  if (!res.ok) throw new Error(`the list of pictures answered ${res.status}`);
  return (await res.json()).features;
}

const MARGIN = 0.12; // of the resort's width and height, on each side
/**
 * The frame of the picture. It is turned like the 3D model: up is the way one looks from the 3D model's first viewpoint.
 * `at` gives where a place is, as shares of the width and height. `ground` turns such shares into latitude and longitude.
 */
export function frameOf({ origin: [lat0, lon0], perDegree: [perLat, perLon], view, edge }) {
  const long = Math.hypot(...view), up = view.map((v) => -v / long), right = [-up[1], up[0]];
  const turn = (x, z) => [x * right[0] + z * right[1], x * up[0] + z * up[1]];
  const line = Array.from({ length: edge.length / 2 }, (_, i) => turn(edge[2 * i], edge[2 * i + 1]));
  const [s0, s1, t0, t1] = [0, 1].flatMap((k) => [Math.min(...line.map((p) => p[k])), Math.max(...line.map((p) => p[k]))]);
  const wide = (s1 - s0) * (1 + 2 * MARGIN), high = (t1 - t0) * (1 + 2 * MARGIN), left = s0 - (s1 - s0) * MARGIN, top = t1 + (t1 - t0) * MARGIN;
  const share = ([s, t]) => [(s - left) / wide, (top - t) / high];
  return {
    wide, high, edge: line.map(share), north: (Math.atan2(-right[1], -up[1]) * 180) / Math.PI, // how far north is turned from up, to the right
    at: ([lat, lon]) => share(turn((lon - lon0) * perLon, (lat0 - lat) * perLat)),
    ground: ([u, v]) => { const s = left + u * wide, t = top - v * high; return [lat0 - (s * right[1] + t * up[1]) / perLat, lon0 + (s * right[0] + t * up[0]) / perLon]; },
  };
}

/**
 * Reads the newest picture: { taken, clouds, image: { data, width, height }, W, H, matrix }. `matrix` places the image on a canvas of W to H px, as
 * `setTransform` takes it. Gives null if the newest ones don't cover the resort. With `most`, only pictures with less cloud cover than that count.
 * If the newest is the one taken at `known`, nothing is loaded and `same` is true. tools/pictures.mjs uses this too, so nothing here may need a page.
 */
export async function read(space, fine, most, known) {
  const { square } = space, zone = +square.slice(0, 2), [west, north] = cornerOf(square, space.origin[0]), frame = frameOf(space);
  const [a, b, c, d] = [[0, 0], [1, 0], [0, 1], [1, 1]].map((p) => { const [e, n] = utm(...frame.ground(p), zone); return [(e - west) / 10, (north - n) / 10]; }); // in dots of 10 m
  const [x0, x1, y0, y1] = [0, 1].flatMap((k) => { const v = [a, b, c, d].map((p) => p[k]); return [Math.floor(Math.min(...v) / 2) * 2 - 2, Math.ceil(Math.max(...v) / 2) * 2 + 2]; });
  const box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  for (const { id, properties: about } of await list(square, most)) {
    if (about.datetime === known) return { same: true };
    const [, , day] = id.split("_");
    const url = `${FILES}/${zone}/${square[2]}/${square.slice(3)}/${day.slice(0, 4)}/${+day.slice(4, 6)}/${id}`, level = fine ? 0 : 1, dot = 2 ** level;
    const colors = await Promise.all(["B04", "B03", "B02"].map((name) => band(`${url}/${name}.tif`, level, box)));
    let empty = 0;
    for (const value of colors[0]) if (!value) empty++;
    if (empty > colors[0].length / 20) continue; // the edge of the satellite's path ran through the resort
    const lift = about["earthsearch:boa_offset_applied"] === false ? 1000 : 0;
    const image = { data: new Uint8ClampedArray(colors[0].length * 4).fill(255), width: box.w / dot, height: box.h / dot };
    colors.forEach((values, c) => { for (let i = 0; i < values.length; i++) image.data[i * 4 + c] = tone(values[i] - lift); });
    // Turned into the frame: the frame's corners a, b and c go to the corners of the canvas
    const W = Math.round(frame.wide / 5), H = Math.round(frame.high / 5), [bx, by, cx, cy] = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], area = bx * cy - by * cx;
    const [m0, m1, m2, m3] = [(W * cy) / area, (-H * by) / area, (-W * cx) / area, (H * bx) / area], [x, y] = [box.x - a[0], box.y - a[1]];
    return { taken: about.datetime, clouds: about["eo:cloud_cover"], image, W, H, matrix: [m0 * dot, m1 * dot, m2 * dot, m3 * dot, m0 * x + m2 * y, m1 * x + m3 * y] };
  }
  return null;
}

/** Draws the newest picture on the canvas and tells when it was taken, or gives null or { same }, as `read` does. */
export async function newest(canvas, space, fine, most, known) {
  const got = await read(space, fine, most, known);
  if (!got?.image) return got;
  const { taken, clouds, image, W, H, matrix } = got, flat = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
  flat.getContext("2d").putImageData(new ImageData(image.data, image.width), 0, 0);
  const pen = Object.assign(canvas, { width: W, height: H }).getContext("2d");
  pen.imageSmoothingQuality = "high";
  pen.setTransform(...matrix);
  pen.drawImage(flat, 0, 0);
  return { taken, clouds };
}

const STORE = "https://raw.githubusercontent.com/Nvertd/Whether-Weather/pictures/"; // the branch that .github/workflows/pictures.yml fills
const FRESH = 36 * 3600e3; // ms after which the job seems to have stopped: it looks every 6 hours
/** Tells for which frame a finished picture was made. */
export const keyOf = (space) => { const { wide, high, north } = frameOf(space); return [wide, high, north, ...space.origin].map((v) => +v.toFixed(3)).join(); };
/** The finished pictures of a resort, { newest, clear }, each as { file, taken, clouds }. Gives null when there are none for this frame, or the job has stopped. */
export async function madeFor(id, space) {
  try {
    const res = await fetch(`${STORE}${id}.json`), it = res.ok ? await res.json() : null;
    return it && it.key === keyOf(space) && Date.now() - Date.parse(it.checked) < FRESH ? it : null;
  } catch { return null; }
}
/** Draws a finished picture on the canvas. */
export async function finished(canvas, { file, taken, clouds }) {
  const img = Object.assign(new Image(), { crossOrigin: "anonymous", src: STORE + file });
  await img.decode();
  Object.assign(canvas, { width: img.naturalWidth, height: img.naturalHeight }).getContext("2d").drawImage(img, 0, 0);
  return { taken, clouds };
}
