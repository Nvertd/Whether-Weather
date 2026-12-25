// The first view of the 3D models. After a new or changed model, or after a change of the tilt in js/resorts.js:
//   node tools/look.mjs view [id …]      finds the best angle to look from, for each resort and for a shared mountain as a whole, and writes it into resort.js. Without an id for all of them. How it chooses: `turns`
//   node tools/look.mjs pictures <id> …  draws dark.webp and light.webp, the first view without weather that stands in while the model loads. Again whenever the view or the model has changed
// The second is made for each resort of a shared mountain, because the areas of the others are gray. It needs `playwright` with Chromium and `sharp`.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { readModel } from "../js/pack.js";

const root = new URL("../", import.meta.url), [, , what, ...ids] = process.argv;
const file = (path) => readFileSync(new URL(path, root));
const WIDE = 700, HIGH = 789; // dots of a picture at most

const DOT = 20, EVERY = 5; // m on the mountain for each dot of the test pictures, and degrees between them
const NEARLY = 0.97; // angles this close to the best count as just as good

/**
 * Looks at a model from all around, as high above the horizon as the page does, and scores each angle for the resort and on a shared mountain for each of its members too:
 * how many m² of its runs one sees, times how large the page can show the whole model from there. A long side fits less large than a short one, and slopes that face away or lie behind others don't count.
 * The answer is the middle of the angles that are nearly as good as the best, so that a small change of the model doesn't turn it around. Gives { id: { turn, seen } }, `seen` in km².
 */
export function turns(id, tilt) {
  const { asset: { extras: { areas } }, parts } = readModel(JSON.parse(file(`resorts/${id}/model.json`)));
  const own = areas && Int16Array.from({ length: areas.wide * areas.high }), rad = Math.PI / 180, st = Math.sin(tilt * rad), ct = Math.cos(tilt * rad);
  if (areas) for (let i = 0, at = 0; i < areas.cells.length; i += 2) own.fill(areas.cells[i + 1], at, at += areas.cells[i]);
  const owner = (x, z) => {
    if (!areas) return 0;
    const column = Math.floor((x - areas.x) / areas.step), row = Math.floor((z - areas.z) / areas.step);
    return column < 0 || row < 0 || column >= areas.wide || row >= areas.high ? -1 : own[row * areas.wide + column];
  };
  const solid = parts.filter(({ name }) => ["terrain", "base", "trees", "runs"].includes(name)).map(({ name, position: p, index }) => ({
    p, index, size: name !== "trees", dots: new Float32Array(p.length), lift: name === "runs" ? 6 : 0, // m nearer, because runs lie on the ground
    whose: name === "runs" ? Array.from({ length: index.length / 3 }, (_, t) => { const c = [0, 1, 2].map((k) => index[t * 3 + k] * 3); return owner((p[c[0]] + p[c[1]] + p[c[2]]) / 3, (p[c[0] + 2] + p[c[1] + 2] + p[c[2] + 2]) / 3); }) : null,
  }));
  const names = [id, ...(areas?.ids ?? [])], scores = names.map(() => []), seen = names.map(() => []);
  for (let turn = 0; turn < 360; turn += EVERY) {
    const east = Math.sin(turn * rad), south = -Math.cos(turn * rad); // towards the viewer
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const { p, dots, size } of solid) for (let i = 0; i < p.length; i += 3) {
      const to = p[i] * east + p[i + 2] * south, x = (p[i + 2] * east - p[i] * south) / DOT, y = (p[i + 1] * ct - to * st) / DOT;
      dots[i] = x; dots[i + 1] = y; dots[i + 2] = p[i + 1] * st + to * ct;
      if (size) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const wide = Math.ceil(x1 - x0) + 1, high = Math.ceil(y1 - y0) + 1, near = new Float32Array(wide * high).fill(-Infinity), shows = new Int16Array(wide * high).fill(-1);
    for (const { dots, index, lift, whose } of solid) for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], ax = dots[a] - x0, ay = dots[a + 1] - y0, bx = dots[b] - x0, by = dots[b + 1] - y0, cx = dots[c] - x0, cy = dots[c + 1] - y0;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(high - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(wide - 1, Math.max(ax, bx, cx)); x++) {
        const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area, w = 1 - u - v;
        if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
        const at = y * wide + x, z = u * dots[a + 2] + v * dots[b + 2] + w * dots[c + 2] + lift;
        if (z > near[at]) { near[at] = z; shows[at] = whose ? whose[t / 3] : -1; }
      }
    }
    const count = names.map(() => 0);
    for (const who of shows) if (who >= 0) { count[0] += 1; if (areas) count[who + 1] += 1; }
    count.forEach((n, i) => { seen[i].push((n * DOT * DOT) / 1e6); scores[i].push(n / Math.max(x1 - x0, y1 - y0)); }); // the room for the model is about square
  }
  return Object.fromEntries(names.map((name, i) => {
    const all = scores[i], n = all.length, best = all.indexOf(Math.max(...all)), good = (at) => all[(at + n) % n] >= NEARLY * all[best];
    let from = best, to = best;
    while (to - from < n && good(from - 1)) from -= 1;
    while (to - from < n && good(to + 1)) to += 1;
    const middle = (Math.round((from + to) / 2) + n) % n;
    return [name, { turn: middle * EVERY, seen: seen[i][middle] }];
  }));
}

/** Writes the best angle into the resort.js of each resort and shared mountain with a model. One whose view was set by hand (`byHand`) only hears the proposal. */
async function view() {
  const { RESORTS, SHARED } = await import("../js/resorts.js"), { tilt } = RESORTS.find((r) => r.id === "happo-one").view3d;
  const all = [...SHARED, ...RESORTS.filter((r) => r.model && !r.linked)], chosen = ids.length ? all.filter((r) => ids.includes(r.id) || r.members?.some((m) => ids.includes(m))) : all;
  for (const { id } of chosen) for (const [name, { turn, seen }] of Object.entries(turns(id, tilt))) {
    const path = `resorts/${name}/resort.js`, old = file(path).toString(), had = +/\bturn: ([\d.]+)/.exec(old)?.[1], kept = /\bbyHand: true/.test(old);
    const about = `${name}: ${turn}°, ${seen.toFixed(2)} km² of its runs in sight${kept ? `. Set by hand to ${had}°, which stays` : had === turn ? ", as before" : had ? `, was ${had}°` : ""}`;
    console.log(about);
    if (kept || had === turn) continue;
    const entry = name !== id ? `  view3d: { turn: ${turn} },\n` : `  view3d: {\n    turn: ${turn},\n    wind: ${wind(id)},\n  },\n`;
    const made = had ? old.replace(/\bturn: [\d.]+/, `turn: ${turn}`) : old.replace(/^  (pictures|space|done):/m, (line) => entry + line);
    if (made === old) throw new Error(`${path}: no place for view3d, put in ${entry}`);
    writeFileSync(new URL(path, root), made);
  }
}
/** A place for the wind arrow: over the middle of the lifts. */
function wind(id) {
  const { asset: { extras: { vertical_scale: up } }, parts } = readModel(JSON.parse(file(`resorts/${id}/model.json`))), ends = [];
  for (const { extras, position: p } of parts) if (extras?.bottom_m != null) {
    let low = 0, high = 0;
    for (let i = 0; i < p.length; i += 3) { if (p[i + 1] < p[low + 1]) low = i; if (p[i + 1] > p[high + 1]) high = i; }
    ends.push(p.subarray(low, low + 3), p.subarray(high, high + 3));
  }
  const [x, y, z] = [0, 1, 2].map((k) => ends.reduce((sum, p) => sum + p[k], 0) / ends.length);
  return `{ east: ${Math.round(x)}, south: ${Math.round(z)}, altitude: ${Math.round(y / up / 10) * 10 + 150}, size: 0.5 }`;
}

async function pictures() {
  const need = createRequire(import.meta.url), { chromium } = need("playwright"), sharp = need("sharp");
  const TYPES = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json" };
  const server = createServer((ask, answer) => {
    const path = new URL(ask.url, "http://x").pathname.slice(1) || "page.html";
    try { answer.setHeader("content-type", TYPES[extname(path)] ?? "application/octet-stream"); answer.end(file(path)); } catch { answer.statusCode = 404; answer.end(); }
  });
  await new Promise((go) => server.listen(0, go));
  const browser = await chromium.launch({ args: ["--use-gl=swiftshader"] });
  for (const id of ids) for (const theme of ["dark", "light"]) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 1000 }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: "reduce" });
    await page.addInitScript((who) => localStorage.setItem("weather:last", who), id);
    await page.route((url) => url.hostname !== "localhost", () => {}); // no weather: it never answers, and the model starts without it
    await page.goto(`http://localhost:${server.address().port}/`);
    await page.waitForFunction(() => document.querySelector(".scene")?.view3d, null, { timeout: 60000 });
    const made = await page.evaluate(async () => {
      const { view3d } = document.querySelector(".scene"), canvas = document.querySelector(".scene canvas");
      view3d.show({ wind: false, lines: false, sun: false });
      await new Promise((go) => setTimeout(go, 300));
      let url = "";
      const real = window.requestAnimationFrame; // the picture is only there right after it is drawn
      window.requestAnimationFrame = (draw) => real((at) => { draw(at); url = canvas.toDataURL("image/png"); });
      for (let i = 0; !url && i < 100; i++) { view3d.draw(); await new Promise((go) => setTimeout(go, 200)); }
      return url;
    });
    const { data, info } = await sharp(Buffer.from(made.split(",")[1], "base64")).trim({ background: "#00000000", threshold: 2 }).resize({ width: WIDE, height: HIGH, fit: "inside" }).webp({ quality: 88, effort: 6 }).toBuffer({ resolveWithObject: true });
    if (info.size < 1e4) throw new Error(`${id} ${theme}: the picture is empty, try again`);
    writeFileSync(new URL(`resorts/${id}/${theme}.webp`, root), data);
    console.log(`${id} ${theme}: ${info.width} × ${info.height}, ${Math.round(info.size / 1024)} KB`);
    await page.close();
  }
  await browser.close();
  server.close();
}

if (what === "view") await view();
else if (what === "pictures") await pictures();
else throw new Error("node tools/look.mjs view [id …] | pictures <id> …");
