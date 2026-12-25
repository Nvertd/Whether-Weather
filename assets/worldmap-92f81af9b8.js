// The map on the resort page. Resorts that are close together share one mark until the map is near enough.
// Those that stay together even then, such as the ones in Hakuba, fan out from their mark.
import { SIZE, TOP, BOTTOM, LAND, BORDERS } from "./world-ac48c5b23e.js";
import { icon } from "./icons-977e50d492.js";
import { nameFor } from "./areas-1ef8aba2c4.js";

const north = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
/** Where a [latitude, longitude] is on the map, in its own units. */
export const onMap = ([lat, lon]) => [((lon + 180) / 360) * SIZE, ((north(TOP) - north(lat)) / (2 * Math.PI)) * SIZE];
const HIGH = onMap([BOTTOM, 0])[1], NEAREST = 4.5; // px for each unit when fully zoomed in, where a coast still shows

/** Puts points { x, y } that are closer than `gap` to a group's first one into groups. */
export function groups(points, gap) {
  const all = [];
  for (const p of points) {
    const g = all.find((o) => Math.hypot(o.x - p.x, o.y - p.y) < gap);
    if (g) g.members.push(p); else all.push({ x: p.x, y: p.y, members: [p] });
  }
  for (const g of all) for (const k of ["x", "y"]) g[k] = g.members.reduce((sum, p) => sum + p[k], 0) / g.members.length;
  return all;
}
/** Fills `box` with the map. `list` holds the resorts, and those with an `id` can be opened. Returns { show(resorts, near, hits) }. */
export function startMap(box, list) {
  box.innerHTML = `<svg aria-hidden="true"><path class="land" d="${LAND}"/><path class="borders" d="${BORDERS}"/></svg><svg class="fan" aria-hidden="true"><path/></svg><div class="marks"></div>
    <div class="views"><button class="iconbtn" data-zoom="2.5" aria-label="Closer">${icon("plus")}</button><button class="iconbtn" data-zoom="0.4" aria-label="Farther">${icon("minus")}</button><button class="iconbtn" data-zoom="0" aria-label="Whole world">${icon("globe")}</button></div>`;
  const svg = box.querySelector("svg"), marks = box.querySelector(".marks");
  let shown = list, hits = list, view = null, moving = 0, keys = "", open = ""; // view: the middle { x, y } in map units, and k pixels for each unit. open: the group that is fanned out

  const least = () => Math.max(box.clientWidth / SIZE, box.clientHeight / HIGH);
  function keep({ x, y, k }) { // inside the map
    k = Math.min(NEAREST, Math.max(least(), k));
    const w = box.clientWidth / k / 2, h = box.clientHeight / k / 2;
    return { k, x: Math.min(SIZE - w, Math.max(w, x)), y: Math.min(HIGH - h, Math.max(h, y)) };
  }
  /** The view that holds these resorts. */
  function around(resorts) {
    const at = resorts.map((r) => onMap(r.at)), xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const room = Math.min((box.clientWidth - 170) / (x1 - x0 || 1e-6), (box.clientHeight - 90) / (y1 - y0 || 1e-6));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: resorts.length > 1 ? room : 1.2 }; // one alone shows with its country
  }

  const nameOf = (g) => g.members.map((m) => m.r.name).join();
  function draw() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    view = keep(view ?? { ...around(list), k: 0 });
    svg.setAttribute("viewBox", `${view.x - w / view.k / 2} ${view.y - h / view.k / 2} ${w / view.k} ${h / view.k}`);
    box.classList.toggle("whole", view.k <= least() * 1.001);
    const points = shown.map((r) => { const [x, y] = onMap(r.at); return { r, x: (x - view.x) * view.k + w / 2, y: (y - view.y) * view.k + h / 2 }; });
    let all = groups(points, 30), lines = "";
    const fanned = view.k > NEAREST * 0.99 && all.find((g) => nameOf(g) === open);
    if (!fanned) { if (view.k < NEAREST * 0.9) open = ""; } else {
      const fan = [...fanned.members].sort((a, b) => a.y - b.y).map((m, i, { length }) => ({ left: true, x: fanned.x - 44, y: fanned.y + (i - (length - 1) / 2) * 32, members: [m] }));
      lines = fan.map((f) => `M${fanned.x.toFixed(1)} ${fanned.y.toFixed(1)}L${f.x.toFixed(1)} ${f.y.toFixed(1)}`).join("");
      all = [...all.filter((g) => g !== fanned), ...fan];
    }
    box.querySelector(".fan path").setAttribute("d", lines);
    const now = all.map(nameOf).join("|");
    if (now !== keys) { // the marks are only made again when they change, so the keyboard keeps its place
      keys = now;
      marks.replaceChildren(...all.map(({ members }) => {
        const { r } = members[0], many = members.length > 1, ready = members.some((m) => m.r.id);
        const el = document.createElement(many || r.id ? "button" : "span");
        el.className = `mark${ready ? "" : " soon"}${many ? " many" : ""}`;
        const name = many ? nameFor(members.map((m) => m.r)) : r.name;
        el.innerHTML = `<i>${many ? members.length : ""}</i><b>${name}</b>`;
        if (many) { el.setAttribute("aria-label", `${members.length} resorts, ${name}. Show them`); el.members = members.map((m) => m.r); }
        else if (r.id) el.dataset.resort = r.id;
        else el.dataset.tip = "Not available yet";
        return el;
      }));
    }
    all.forEach((g, n) => marks.children[n].classList.toggle("dim", !g.members.some((m) => hits.includes(m.r))));
    const views = box.querySelector(".views"), taken = [{ x: views.offsetLeft, y: views.offsetTop, w: views.offsetWidth, h: views.offsetHeight, n: -1 }];
    all.forEach((g, n) => {
      const el = marks.children[n], label = el.lastChild, lw = label.offsetWidth, lh = label.offsetHeight, r = g.members.length > 1 ? 15 : 9;
      el.style.transform = `translate(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px)`;
      taken.push({ x: g.x - r, y: g.y - r, w: 2 * r, h: 2 * r, n });
      el.spot = { r, lw, lh };
    });
    all.forEach((g, n) => { // each name goes where it covers nothing: right, left, below or above
      const el = marks.children[n], { r, lw, lh } = el.spot;
      const right = [r + 4, -lh / 2], left = [-r - 4 - lw, -lh / 2];
      const free = [...(g.left ? [left, right] : [right, left]), [-lw / 2, r + 3], [-lw / 2, -r - 3 - lh]].find(([dx, dy]) => {
        const x = g.x + dx, y = g.y + dy;
        return x >= 4 && x + lw <= w - 4 && !taken.some((t) => t.n !== n && x < t.x + t.w && x + lw > t.x && y < t.y + t.h && y + lh > t.y);
      });
      el.lastChild.style.visibility = free ? "" : "hidden";
      if (!free) return;
      el.lastChild.style.transform = `translate(${free[0].toFixed(1)}px, ${free[1].toFixed(1)}px)`;
      taken.push({ x: g.x + free[0], y: g.y + free[1], w: lw, h: lh, n });
    });
  }

  /** Glides to a view. `fan` is the group that fans out on arrival. */
  function go(to, fan = "") {
    cancelAnimationFrame(moving);
    to = keep(to);
    const from = view, start = performance.now();
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) { view = to; open = fan; return draw(); }
    const step = (time) => {
      const t = Math.min(1, Math.max(0, (time - start) / 450)), e = t * t * (3 - 2 * t), k = from.k * (to.k / from.k) ** e;
      const part = Math.abs(to.k - from.k) < 1e-9 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k); // the target stays in sight
      view = { k, x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
      if (t === 1) open = fan;
      draw();
      if (t < 1) moving = requestAnimationFrame(step);
    };
    moving = requestAnimationFrame(step);
  }
  /** Goes to these resorts. Those that share one mark even from the nearest fan out from it. */
  function focus(resorts) {
    const to = around(resorts), near = resorts.map((r) => { const [x, y] = onMap(r.at); return { x: x * NEAREST, y: y * NEAREST }; });
    if (resorts.length < 2 || to.k <= NEAREST || groups(near, 30).length > 1) return go(to);
    go({ ...to, k: NEAREST, x: to.x - 60 / NEAREST }, resorts.map((r) => r.name).join()); // with room for the names
  }
  /** Zooms while the place under a point of the box stays there. */
  function zoomAt(by, px, py, glide) {
    const k = Math.min(NEAREST, Math.max(least(), view.k * by)), dx = px - box.clientWidth / 2, dy = py - box.clientHeight / 2;
    const to = { k, x: view.x + dx / view.k - dx / k, y: view.y + dy / view.k - dy / k };
    if (glide) go(to); else { cancelAnimationFrame(moving); view = to; draw(); }
  }

  box.addEventListener("click", (e) => {
    const by = e.target.closest("[data-zoom]")?.dataset.zoom, mark = e.target.closest(".many");
    if (by === "0") go({ ...around(list), k: 0 });
    else if (by) zoomAt(+by, box.clientWidth / 2, box.clientHeight / 2, true);
    else if (mark) focus(mark.members);
  });
  box.addEventListener("wheel", (e) => {
    if (e.deltaY > 0 && box.classList.contains("whole")) return; // the page scrolls instead
    e.preventDefault();
    const at = box.getBoundingClientRect();
    zoomAt(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) / 300), e.clientX - at.x, e.clientY - at.y);
  }, { passive: false });
  const fingers = new Map();
  box.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener("pointermove", (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], here = [e.clientX, e.clientY];
    fingers.set(e.pointerId, here);
    cancelAnimationFrame(moving);
    const share = other ? 2 : 1; // with two fingers, each moves the map by half
    view = { ...view, x: view.x - (here[0] - old[0]) / view.k / share, y: view.y - (here[1] - old[1]) / view.k / share };
    if (other) {
      const at = box.getBoundingClientRect(), far = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1;
      zoomAt(far(here) / far(old), (here[0] + other[0]) / 2 - at.x, (here[1] + other[1]) / 2 - at.y);
    } else draw();
  });
  for (const type of ["pointerup", "pointercancel"]) box.addEventListener(type, (e) => fingers.delete(e.pointerId));
  new ResizeObserver(draw).observe(box);

  return {
    /** Shows only these resorts, from near by or on the whole world. Those that are not in `found` are paler. */
    show(resorts, near, found = resorts) {
      shown = resorts; hits = found;
      if (box.clientWidth) { draw(); if (resorts.length) near ? focus(resorts) : go({ ...around(list), k: 0 }); }
    },
  };
}
