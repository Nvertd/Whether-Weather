// The first view of the 3D models. After a new or changed model or trail map:
//   node tools/look.mjs view [id …]      finds the best view, for each resort and for a shared mountain as a whole, and writes it into resort.js. Without an id for all of them. How it chooses: `views`
//   node tools/look.mjs pictures <id> …  draws dark.webp and light.webp, the first view without weather that stands in while the model loads. Again whenever the view or the model has changed
// The second is made for each resort of a shared mountain, because the areas of the others are gray. It needs `playwright` with Chromium and `sharp`.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { readModel } from "../js/pack.js";

const root = new URL("../", import.meta.url), [, , what, ...ids] = process.argv;
const file = (path) => readFileSync(new URL(path, root));
const maps = JSON.parse(file("tools/maps.json")); // see there
const WIDE = 700, HIGH = 789; // dots of a picture at most


const ASIDE = 60, TILTS = [10, 35]; // degrees: how far from the usual direction the view may look, and how high above the horizon: lower hides what lies behind, higher looks flat like a plan
const LESS = 0.3; // how much less a view counts at the end of that way. One at half of it loses a quarter of that
const DOTS = 220; // how wide the test pictures are
const rad = Math.PI / 180, round = (degrees) => ((degrees % 360) + 360) % 360;

/** The two ends of each lift of a model: { name, area, low, high }, as [east, up, south] in m. */
function lifts(parts) {
  return parts.filter(({ extras }) => extras?.bottom_m != null).map(({ name, extras: { area }, position: p }) => {
    let low = 0, high = 0;
    for (let i = 0; i < p.length; i += 3) { if (p[i + 1] < p[low + 1]) low = i; if (p[i + 1] > p[high + 1]) high = i; }
    return { name, area, low: p.subarray(low, low + 3), high: p.subarray(high, high + 3) };
  });
}
/**
 * From where a resort is usually seen, as the compass direction to the viewer. With a trail map in tools/maps.json, that of the map: the difference between where a lift points on it and where it points on the ground is the direction that the map looks in, and long lifts count more.
 * Each part of a shared mountain has its own lifts and so its own direction, because a painted map bends the ground to show every slope from the front. Without a map one looks from the base towards the peak: against the way that the lifts go up.
 */
export function usual(id, parts, areas) {
  const map = maps[id]?.lifts, found = {};
  for (const name of [id, ...(areas?.ids ?? [])]) {
    let east = 0, north = 0, from = "base to peak";
    const own = lifts(parts).filter(({ area }) => name === id || area === name), drawn = own.filter((l) => map?.[l.name]);
    if (map) for (const lift of Object.keys(map)) if (!parts.some((p) => p.name === lift)) throw new Error(`tools/maps.json: the model of ${id} has no lift ${lift}`);
    for (const { name: lift, low, high } of drawn.length ? drawn : own) {
      const x = high[0] - low[0], z = high[2] - low[2], long = Math.hypot(x, z);
      let turned = 0;
      if (drawn.length) { const [x0, y0, x1, y1] = map[lift]; turned = Math.atan2(x1 - x0, y0 - y1); from = "map"; }
      const to = Math.atan2(x, -z) - turned + Math.PI;
      east += long * Math.sin(to); north += long * Math.cos(to);
    }
    found[name] = { turn: Math.round(round(Math.atan2(east, north) / rad)), from };
  }
  return found;
}

/**
 * The best view of a model, and of a shared mountain for each of its members too: { id: { turn, tilt, usual, from, seen } }.
 * It tries the angles around the usual direction, first in large steps and then in small ones around the best. A view's score is the part of the picture that the runs in sight fill: slopes that face away or lie behind others don't count, and the picture is as large as the mountain's longer side needs, or that of the member alone. The farther from the usual direction, the less it counts.
 */
export function views(id) {
  const { asset: { extras: { areas } }, parts } = readModel(JSON.parse(file(`resorts/${id}/model.json`)));
  const own = areas && Int16Array.from({ length: areas.wide * areas.high });
  if (areas) for (let i = 0, at = 0; i < areas.cells.length; i += 2) own.fill(areas.cells[i + 1], at, at += areas.cells[i]);
  const owner = (x, z) => {
    if (!areas) return 0;
    const column = Math.floor((x - areas.x) / areas.step), row = Math.floor((z - areas.z) / areas.step);
    return column < 0 || row < 0 || column >= areas.wide || row >= areas.high ? -1 : own[row * areas.wide + column];
  };
  const solid = parts.filter(({ name }) => ["terrain", "base", "trees", "runs"].includes(name)).map(({ name, position: p, index }) => ({
    name, p, index, dots: new Float32Array(p.length), lift: name === "runs" ? 6 : 0, // m nearer, because runs lie on the ground
    whose: Int16Array.from({ length: p.length / 3 }, (_, i) => owner(p[i * 3], p[i * 3 + 2])),
  }));
  const from = usual(id, parts, areas), made = {};
  for (const [n, name] of [id, ...(areas?.ids ?? [])].entries()) {
    const mine = (who) => !n || who === n - 1, tried = new Map();
    const score = (aside, tilt) => {
      const key = `${aside} ${tilt}`;
      if (Math.abs(aside) > ASIDE || tilt < TILTS[0] || tilt > TILTS[1]) return -1;
      if (!tried.has(key)) tried.set(key, share(from[name].turn + aside, tilt, mine) * (1 - LESS * (aside / ASIDE) ** 2));
      return tried.get(key);
    };
    let best = [0, 18];
    const look = (list) => { for (const at of list) if (score(...at) > score(...best)) best = at; };
    look([-60, -40, -20, 0, 20, 40, 60].flatMap((aside) => [10, 18, 26, 34].map((tilt) => [aside, tilt])));
    for (const [wide, high] of [[10, 4], [5, 2]]) { const [a, t] = best; look([-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [a + i * wide, t + j * high]))); }
    made[name] = { turn: round(from[name].turn + best[0]), tilt: best[1], aside: best[0], from: from[name].from, usual: from[name].turn, seen: share(from[name].turn + best[0], best[1], mine) };
  }
  return made;

  /** The part of a square picture that the runs in sight fill from there. */
  function share(turn, tilt, mine) {
    const east = Math.sin(turn * rad), south = -Math.cos(turn * rad), st = Math.sin(tilt * rad), ct = Math.cos(tilt * rad); // towards the viewer
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const { name, p, dots, whose } of solid) for (let i = 0; i < p.length; i += 3) {
      const to = p[i] * east + p[i + 2] * south, x = p[i + 2] * east - p[i] * south, y = p[i + 1] * ct - to * st;
      dots[i] = x; dots[i + 1] = y; dots[i + 2] = p[i + 1] * st + to * ct;
      if (name === "terrain" && mine(whose[i / 3])) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const dot = Math.max(x1 - x0, y1 - y0) / DOTS, wide = Math.ceil((x1 - x0) / dot) + 1, high = Math.ceil((y1 - y0) / dot) + 1, near = new Float32Array(wide * high).fill(-Infinity), shows = new Uint8Array(wide * high);
    for (const { name, dots, index, lift, whose } of solid) for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], ax = (dots[a] - x0) / dot, ay = (dots[a + 1] - y0) / dot, bx = (dots[b] - x0) / dot, by = (dots[b + 1] - y0) / dot, cx = (dots[c] - x0) / dot, cy = (dots[c + 1] - y0) / dot;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay), run = name === "runs" && mine(whose[index[t]]) ? 1 : 0;
      if (Math.abs(area) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(high - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(wide - 1, Math.max(ax, bx, cx)); x++) {
        const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area, w = 1 - u - v;
        if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
        const at = y * wide + x, z = u * dots[a + 2] + v * dots[b + 2] + w * dots[c + 2] + lift;
        if (z > near[at]) { near[at] = z; shows[at] = run; }
      }
    }
    return shows.reduce((sum, n) => sum + n, 0) / DOTS ** 2;
  }
}

/** Writes the best view into the resort.js of each resort and shared mountain with a model. One whose view was set by hand (`byHand`) stays as it is. */
async function view() {
  const { RESORTS, SHARED } = await import("../js/resorts.js");
  const all = [...SHARED, ...RESORTS.filter((r) => r.model && !r.linked)], chosen = ids.length ? all.filter((r) => ids.includes(r.id) || r.members?.some((m) => ids.includes(m))) : all;
  for (const { id } of chosen) {
    if (/\bbyHand: true/.test(file(`resorts/${id}/resort.js`).toString())) { console.log(`${id}: set by hand, stays`); continue; }
    for (const [name, { turn, tilt, aside, from, usual, seen }] of Object.entries(views(id))) {
      const path = `resorts/${name}/resort.js`, old = file(path).toString();
      console.log(`${name}: ${turn}°, tilt ${tilt}°. ${from} ${usual}°, ${aside > 0 ? "+" : ""}${aside}°. Runs fill ${Math.round(seen * 100)}% of the picture`);
      const angles = `turn: ${turn}, tilt: ${tilt}`;
      const said = /^  view3d: \{[\s\S]*?\bturn: [\d.]+(?:, tilt: [\d.]+)?/m, entry = name === id ? `  view3d: {\n    ${angles},\n    wind: ${wind(id)},\n  },\n` : `  view3d: { ${angles}, wind: ${wind(id, name)} },\n`;
      const made = name !== id && said.test(old) ? old.replace(/^  view3d: \{.*\},\n/m, entry) : said.test(old) ? old.replace(said, (found) => found.replace(/\bturn: .*/, angles)) : old.replace(/^  (pictures|space|done):/m, (line) => entry + line);
      if (!made.includes(angles)) throw new Error(`${path}: no place for view3d, put in ${entry}`);
      if (made !== old) writeFileSync(new URL(path, root), made);
    }
  }
}
/** A place for the wind arrow: over the middle of the lifts, for a member of a shared mountain over that of its own, close above the highest ground around it. */
function wind(id, member) {
  const { asset: { extras: { vertical_scale: up } }, parts } = readModel(JSON.parse(file(`resorts/${id}/model.json`))), all = lifts(parts), long = (list) => { const ends = list.flatMap((l) => [l.low, l.high]), of = (k) => Math.max(...ends.map((p) => p[k])) - Math.min(...ends.map((p) => p[k])); return Math.hypot(of(0), of(2)); };
  const own = member ? all.filter((l) => l.area === member) : all, ends = own.flatMap((l) => [l.low, l.high]), [x, y, z] = [0, 1, 2].map((k) => ends.reduce((sum, p) => sum + p[k], 0) / ends.length);
  let altitude = Math.round(y / up / 10) * 10 + 150;
  if (member) {
    const small = Math.max(0.15, long(own) / long(all)), { position: p } = parts.find((q) => q.name === "terrain");
    let top = y;
    for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - x, p[i + 2] - z) < 200 * small) top = Math.max(top, p[i + 1]);
    altitude = Math.round((top + 130 * small) / up);
  }
  return `{ east: ${Math.round(x)}, south: ${Math.round(z)}, altitude: ${altitude}, size: 0.5 }`;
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
    const { url, cut } = await page.evaluate(async () => {
      const { view3d } = document.querySelector(".scene"), canvas = document.querySelector(".scene canvas");
      view3d.show({ wind: false, lines: false, sun: false });
      await new Promise((go) => setTimeout(go, 300));
      const cut = view3d.cutOut();
      let url = "";
      const real = window.requestAnimationFrame; // the picture is only there right after it is drawn
      window.requestAnimationFrame = (draw) => real((at) => { draw(at); url = canvas.toDataURL("image/png"); });
      for (let i = 0; !url && i < 100; i++) { view3d.draw(); await new Promise((go) => setTimeout(go, 200)); }
      return { url, cut };
    });
    const whole = sharp(Buffer.from(url.split(",")[1], "base64")), { width, height } = await whole.metadata();
    const [x, y, wide, high] = (cut ?? [0, 0, 1, 1]).map((part, i) => Math.round(part * (i % 2 ? height : width)));
    const { data, info } = await (cut ? whole.extract({ left: x, top: y, width: wide, height: high }) : whole.trim({ background: "#00000000", threshold: 2 })).resize({ width: WIDE, height: HIGH, fit: "inside" }).webp({ quality: 88, effort: 6 }).toBuffer({ resolveWithObject: true });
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
