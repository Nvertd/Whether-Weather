// The first view of a resort's 3D model, before anyone sets it by hand on tune.html:
//   node tools/look.mjs view hakuba-goryu      prints `view3d`, looking up at the mountain from where its lifts start
//   node tools/look.mjs pictures hakuba-goryu  draws dark.webp and light.webp, the first view without weather that stands in while the model loads
// The second needs `playwright` with Chromium and `sharp`, and takes the view from resort.js. Do it again whenever the view or the model has changed.
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { extname } from "node:path";
import { SHARED } from "../js/resorts.js";

const root = new URL("../", import.meta.url), [, , what, ...ids] = process.argv;
const file = (path) => readFileSync(new URL(path, root));
const WIDE = 700, HIGH = 789; // dots of a picture at most

/** Where the lifts start as seen from where they end, long ones counting more, in degrees from north. */
function view(id) {
  const { asset: { extras: { vertical_scale: up } } } = JSON.parse(file(`resorts/${id}/model.json`)), glb = file(`resorts/${id}/model.glb`), long = glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, 20 + long)), body = glb.subarray(28 + long);
  let east = 0, south = 0, top = [0, -Infinity, 0], sum = [0, 0, 0], count = 0;
  for (const { mesh, extras } of gltf.nodes) if (extras?.bottom_m != null) {
    const a = gltf.accessors[gltf.meshes[mesh].primitives[0].attributes.POSITION], from = gltf.bufferViews[a.bufferView].byteOffset;
    let low = [0, Infinity, 0], high = [0, -Infinity, 0];
    for (let i = 0; i < a.count; i++) {
      const p = [0, 4, 8].map((k) => body.readFloatLE(from + i * 12 + k));
      if (p[1] < low[1]) low = p;
      if (p[1] > high[1]) high = p;
    }
    east += low[0] - high[0]; south += low[2] - high[2];
    if (high[1] > top[1]) top = high;
    for (const p of [low, high]) { sum = sum.map((v, k) => v + p[k]); count += 1; }
  }
  const turn = Math.round((Math.atan2(east, -south) * 180) / Math.PI + 360) % 360, [x, y, z] = sum.map((v) => v / count);
  return `  view3d: {\n    turn: ${turn}, tilt: 14,\n    wind: { east: ${Math.round(x)}, south: ${Math.round(z)}, altitude: ${Math.round(y / up / 10) * 10 + 150}, size: 0.5 },\n  },`;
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
    await page.addInitScript((who) => localStorage.setItem("weather:last", who), SHARED.find((m) => m.id === id)?.members[0] ?? id); // the page of the first resort on a shared mountain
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

if (what === "view") for (const id of ids) console.log(view(id));
else if (what === "pictures") await pictures();
else throw new Error("node tools/look.mjs view|pictures <id> …");
