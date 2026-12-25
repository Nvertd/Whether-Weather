// Mountains, lakes, rivers and a finer coast of Japan for the map of resorts, made by tools/relief.py. They fade in as the map comes closer,
// and nothing of them is loaded before. The shading is gray where the ground is flat, and `mix-blend-mode` leaves the map's own color there.
import { SIZE } from "./world-ac48c5b23e.js";

const FROM = 2, FULL = 6, FINE = 5; // px for each unit of the map: where it starts, where it is all there, and from where on the finer pictures are used
const SOFT = 0.5, HOME = "relief/", APPEAR = 250; // how much of the shading shows, the folder, and ms in which a picture appears

/** Fills `land` (under the shading) and `water` (over it), two <svg> with the view of the map, and the <canvas> between them. `redraw` draws the map again. */
export function startRelief(land, canvas, water, redraw) {
  const pen = canvas.getContext("2d"), pictures = new Map();
  let lines = null, asked = false, again = 0;

  async function load() {
    asked = true;
    try {
      const res = await fetch(`${HOME}lines.json`);
      if (!res.ok) throw new Error(`The map lines answered ${res.status}`);
      const it = await res.json();
      land.innerHTML = `<path class="sea" d="${it.sea}"/><path class="land" d="${it.coast}"/>`;
      water.innerHTML = `<path class="lakes" d="${it.lakes}"/><path class="rivers" d="${it.rivers}"/>`;
      lines = { ...it, tiles: new Set(it.tiles) };
      redraw();
    } catch { again = performance.now() + 20000; asked = false; } // without a connection the plain map stays
  }
  /** The picture with this name when it is there, and since when. */
  function picture(name) {
    if (!pictures.has(name)) {
      const it = { img: new Image(), since: 0 };
      it.img.onload = () => { it.since = performance.now(); redraw(); };
      it.img.src = `${HOME}${name}.webp`;
      pictures.set(name, it);
    }
    const it = pictures.get(name);
    return it.since ? it : null;
  }

  /** Draws for a view { x, y, k } of w to h px. Tells whether something still appears. */
  return ({ x, y, k }, w, h) => {
    const strength = Math.min(1, Math.max(0, Math.log(k / FROM) / Math.log(FULL / FROM)));
    if (strength && !asked && performance.now() > again) load();
    const [left, top] = lines?.at ?? [0, 0], [wide, high] = lines?.span ?? [0, 0];
    const x0 = left - Math.round((left + wide / 2 - x) / SIZE) * SIZE, at = [w / 2 + (x0 - x) * k, h / 2 + (top - y) * k]; // the corner, on the copy of the world in view
    const seen = Boolean(strength && lines && at[0] < w && at[1] < h && at[0] + wide * k > 0 && at[1] + high * k > 0);
    for (const el of [land, canvas, water]) { el.style.display = seen ? "" : "none"; el.style.opacity = el === canvas ? strength * SOFT : strength; }
    if (!seen) return false;
    for (const el of [land, water]) el.setAttribute("transform", `translate(${x0} ${top}) scale(${1 / lines.grid})`);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    pen.clearRect(0, 0, w, h);
    const time = performance.now();
    let busy = false;
    const put = (it, a, b, c, d) => { // from a, b to c, d in units from the corner. Whole px, so that no line shows between two pictures
      if (!it) return;
      const [px, py, qx, qy] = [at[0] + a * k, at[1] + b * k, at[0] + c * k, at[1] + d * k].map(Math.round);
      pen.globalAlpha = Math.min(1, (time - it.since) / APPEAR);
      if (pen.globalAlpha < 1) busy = true;
      pen.drawImage(it.img, px, py, qx - px, qy - py);
    };
    put(picture("all"), 0, 0, wide, high);
    if (k < FINE) return busy;
    const { tile } = lines, first = (from) => Math.max(0, Math.floor(-from / k / tile)), end = (from, long, all) => Math.min(all / tile, Math.ceil((long - from) / k / tile));
    for (let i = first(at[0]); i < end(at[0], w, wide); i++)
      for (let j = first(at[1]); j < end(at[1], h, high); j++)
        if (lines.tiles.has(`${i}-${j}`)) put(picture(`${i}-${j}`), i * tile, j * tile, (i + 1) * tile, (j + 1) * tile);
    return busy;
  };
}
