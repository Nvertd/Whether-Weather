// The newest picture of the resort from space: Sentinel-2, about every 2 to 5 days, 10 m for each dot.
// Earth Search lists the pictures. The pictures lie in Amazon's open data as files whose parts can be read alone
// (cloud optimized GeoTIFF), so the page reads only the square of 100 km² around the resort, once for red, green and blue.
// The ready-made color picture of each date is no use here: snow in the sun is plain white in it.
const LIST = "https://earth-search.aws.element84.com/v1/search";
const FILES = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs";
const CORNER = { "54STF": [199980, 4100040] }; // west and north edge of a map square, in meters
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

/** The newest pictures of the map square, newest first. */
async function list(square) {
  const res = await fetch(LIST, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      collections: ["sentinel-2-l2a"], query: { "grid:code": { eq: `MGRS-${square}` } }, limit: 6, sortby: [{ field: "properties.datetime", direction: "desc" }],
      fields: { include: ["id", "properties.datetime", "properties.eo:cloud_cover", "properties.earthsearch:boa_offset_applied"], exclude: ["assets", "links", "geometry", "bbox"] },
    }),
  });
  if (!res.ok) throw new Error(`the list of pictures answered ${res.status}`);
  return (await res.json()).features;
}

/** Where a place is in the picture, as shares of its width and height. */
export function spot({ square, at, wide, high }, [lat, lon]) {
  const zone = +square.slice(0, 2), mid = utm(...at, zone), p = utm(lat, lon, zone);
  return [(p[0] - mid[0]) / wide + 0.5, (mid[1] - p[1]) / high + 0.5];
}

/** Draws the newest picture on the canvas and tells when it was taken. Gives null if the newest ones don't cover the resort. */
export async function newest(canvas, area, fine) {
  const { square, at, wide, high } = area, [e, n] = utm(...at, +square.slice(0, 2)), [west, north] = CORNER[square];
  const box = { x: Math.round((e - west - wide / 2) / 20) * 2, y: Math.round((north - n - high / 2) / 20) * 2, w: wide / 10, h: high / 10 };
  for (const { id, properties: about } of await list(square)) {
    const [, , day] = id.split("_");
    const url = `${FILES}/${+square.slice(0, 2)}/${square[2]}/${square.slice(3)}/${day.slice(0, 4)}/${+day.slice(4, 6)}/${id}`, level = fine ? 0 : 1;
    const colors = await Promise.all(["B04", "B03", "B02"].map((name) => band(`${url}/${name}.tif`, level, box)));
    let empty = 0;
    for (const value of colors[0]) if (!value) empty++;
    if (empty > colors[0].length / 20) continue; // the edge of the satellite's path ran through the resort
    const lift = about["earthsearch:boa_offset_applied"] === false ? 1000 : 0;
    const w = box.w / 2 ** level, image = new ImageData(w, box.h / 2 ** level);
    colors.forEach((values, c) => { for (let i = 0; i < values.length; i++) image.data[i * 4 + c] = tone(values[i] - lift); });
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
    canvas.width = w;
    canvas.height = image.height;
    canvas.getContext("2d").putImageData(image, 0, 0);
    return { taken: about.datetime, clouds: about["eo:cloud_cover"] };
  }
  return null;
}
