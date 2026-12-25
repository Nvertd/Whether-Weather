// The map on the resort page. Resorts that are close together share one mark until the map is near enough.
// On the last two steps of the zoom, those that are still together fan out from their mark.
import { SIZE, TOP, BOTTOM, LAND, BORDERS } from "./world-ac48c5b23e.js";
import { icon } from "./icons-977e50d492.js";
import { nameFor } from "./areas-1514964e20.js";

const north = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
/** Where a [latitude, longitude] is on the map, in its own units. */
export const onMap = ([lat, lon]) => [((lon + 180) / 360) * SIZE, ((north(TOP) - north(lat)) / (2 * Math.PI)) * SIZE];
const HIGH = onMap([BOTTOM, 0])[1], NOTCH = 2.5, ROW = 25, CLOSE = 200, NEAREST = 4.5 * NOTCH ** 2, FANS = (NEAREST / NOTCH) * 0.99; // px for each unit when fully zoomed in, and from where on marks fan out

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
    <div class="views"><button class="iconbtn" data-zoom="${NOTCH}" aria-label="Closer">${icon("plus")}</button><button class="iconbtn" data-zoom="${1 / NOTCH}" aria-label="Farther">${icon("minus")}</button><button class="iconbtn" data-zoom="0" aria-label="Whole world">${icon("globe")}</button></div><p class="from">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, OpenSkiMap</p>`;
  const svg = box.querySelector("svg"), marks = box.querySelector(".marks");
  let shown = list, hits = list, view = null, moving = 0, keys = ""; // view: the middle { x, y } in map units, and k pixels for each unit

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

  /** How far a mark and its name reach to one side. */
  const pen = document.createElement("canvas").getContext("2d"), lengths = new Map();
  function wide(name) {
    if (!lengths.has(name)) {
      pen.font = `700 13px ${getComputedStyle(box).fontFamily}`;
      lengths.set(name, pen.measureText(name).width + 30);
    }
    return lengths.get(name);
  }
  /** The members of a group in rows with their names: on the left of it, on the right, or on both sides, wherever they cover the least of what is `taken`. */
  function fanOf({ members }, taken, w) {
    const xs = members.map((m) => m.x), ys = members.map((m) => m.y), y0 = (Math.min(...ys) + Math.max(...ys)) / 2, byY = (a, b) => a.y - b.y || a.x - b.x, half = Math.ceil(members.length / 2);
    const column = (some, left) => {
      const long = Math.max(...some.map((m) => wide(m.r.name)));
      const x = left ? Math.max(long, Math.min(...xs) - 30) : Math.min(w - long, Math.max(...xs) + 30);
      return [...some].sort(byY).map((m, i) => {
        const y = y0 + (i - (some.length - 1) / 2) * ROW;
        return { left, x, y, from: m, members: [m], room: left ? [x - long, y - 12, x + 9, y + 12] : [x - 9, y - 12, x + long, y + 12] };
      });
    };
    const across = [...members].sort((a, b) => a.x - b.x), both = [...column(across.slice(0, half), true), ...column(across.slice(half), false)];
    const ways = members.length > 5 ? [both] : [column(members, true), column(members, false), both], costs = ways.map((fan) => taken.filter((t) => meet(fan, t.rooms)).length);
    return ways[costs.indexOf(Math.min(...costs))];
  }
  const meet = (fan, rooms) => fan.some(({ room: a }) => rooms.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]));
  /** The box around a fan and the true places of its resorts. */
  const bounds = (rooms) => [0, 1, 2, 3].map((k) => Math[k < 2 ? "min" : "max"](...rooms.map((a) => a[k])));
  const hull = (fan) => [{ room: bounds([...fan.map((f) => f.room), ...fan.map(({ from: m }) => [m.x, m.y, m.x, m.y])]) }];
  const middleOf = (members) => ({ members, x: members.reduce((sum, m) => sum + m.x, 0) / members.length, y: members.reduce((sum, m) => sum + m.y, 0) / members.length });
  /** Fans out every group on the screen. Those that would reach into each other become one. */
  function spread(all, w, h) {
    const near = (g) => g.x > 0 && g.x < w && g.y > 0 && g.y < h, most = Math.floor((h - 60) / ROW) * 2; // rows that fit on both sides
    const joins = (a, b) => a.members.length + b.members.length <= most && bounds([...a.members, ...b.members].map((m) => [m.x, m.y, m.x, m.y])).every((v, i, [x0, y0]) => i < 2 || v - [x0, y0][i - 2] < CLOSE);
    const away = all.filter((g) => !near(g));
    let here = all.filter(near);
    for (;;) {
      const done = here.filter((g) => g.members.length === 1).map((g) => ({ g, rooms: [[g.x - 9, g.y - 9, g.x + 9, g.y + 9]], marks: [g] }));
      let pair = null;
      for (const g of here) {
        if (g.members.length === 1) continue;
        const fan = fanOf(g, done, w), hit = done.filter((d) => meet(hull(fan), d.rooms)), other = hit.find((d) => joins(d.g, g));
        if (other) { pair = [g, other.g]; break; }
        if ((hit.length || g.members.length > most) && view.k < NEAREST * 0.99) { done.push({ g, rooms: [[g.x - 15, g.y - 15, g.x + 15, g.y + 15]], marks: [g] }); continue; } // no room: it stays one mark until the map is nearer
        done.push({ g, rooms: [hull(fan)[0].room], marks: fan });
      }
      if (!pair) for (const d of done) { // one alone whose name has no room beside a fan joins it
        if (d.g.members.length > 1) continue;
        const { x, y } = d.g, long = wide(d.g.members[0].r.name), spots = [[x + 13, y - 10, x + long, y + 10], [x - long, y - 10, x - 13, y + 10], [x - long / 2, y + 12, x + long / 2, y + 31], [x - long / 2, y - 31, x + long / 2, y - 12]];
        const hit = (spot) => done.filter((o) => o !== d && meet([{ room: spot }], o.rooms));
        if (spots.some((spot) => spot[0] >= 4 && spot[2] <= w - 4 && !hit(spot).length)) continue;
        const fan = spots.flatMap(hit).find((o) => o.g.members.length > 1 && joins(o.g, d.g));
        if (fan) { pair = [d.g, fan.g]; break; }
      }
      if (!pair) return [...away, ...done.flatMap((d) => d.marks)];
      here = [...here.filter((g) => !pair.includes(g)), { ...middleOf(pair.flatMap((g) => g.members)) }];
    }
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
    if (view.k >= FANS) {
      all = spread(all, w, h);
      for (const { from, x, y } of all) if (from) lines += `M${from.x.toFixed(1)} ${from.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}M${(from.x - 2).toFixed(1)} ${from.y.toFixed(1)}a2 2 0 1 0 4 0a2 2 0 1 0-4 0`; // a dot at the true place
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
        el.innerHTML = `<i${members.length > 99 ? ' class="much"' : ""}>${many ? members.length : ""}</i><b>${name}</b>`;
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
      const free = g.from ? (g.left ? left : right) : [right, left, [-lw / 2, r + 3], [-lw / 2, -r - 3 - lh]].find(([dx, dy]) => {
        const x = g.x + dx, y = g.y + dy;
        return x >= 4 && x + lw <= w - 4 && !taken.some((t) => t.n !== n && x < t.x + t.w && x + lw > t.x && y < t.y + t.h && y + lh > t.y);
      });
      el.lastChild.style.visibility = free ? "" : "hidden";
      if (!free) return;
      el.lastChild.style.transform = `translate(${free[0].toFixed(1)}px, ${free[1].toFixed(1)}px)`;
      taken.push({ x: g.x + free[0], y: g.y + free[1], w: lw, h: lh, n });
    });
  }

  /** Glides to a view. */
  function go(to) {
    cancelAnimationFrame(moving);
    to = keep(to);
    const from = view, start = performance.now();
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) { view = to; return draw(); }
    const step = (time) => {
      const t = Math.min(1, Math.max(0, (time - start) / 450)), e = t * t * (3 - 2 * t), k = from.k * (to.k / from.k) ** e;
      const part = Math.abs(to.k - from.k) < 1e-9 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k); // the target stays in sight
      view = { k, x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
      draw();
      if (t < 1) moving = requestAnimationFrame(step);
    };
    moving = requestAnimationFrame(step);
  }
  /** Goes to these resorts, near enough that none is hidden behind another. */
  function focus(resorts) {
    const to = around(resorts), k = Math.min(NEAREST, to.k);
    const together = resorts.length > 1 && groups(resorts.map((r) => { const [x, y] = onMap(r.at); return { x: x * k, y: y * k }; }), 30).length < resorts.length;
    go({ ...to, k: together ? Math.max(k, FANS * 1.02) : k });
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
    else if (mark) { const to = around(mark.members); if (to.k > FANS) focus(mark.members); else go(to); }
  });
  box.addEventListener("wheel", (e) => {
    if (e.deltaY > 0 && box.classList.contains("whole")) return; // the page scrolls instead
    e.preventDefault();
    const at = box.getBoundingClientRect();
    zoomAt(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) / 300), e.clientX - at.x, e.clientY - at.y);
  }, { passive: false });
  const fingers = new Map();
  box.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, a")) return;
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
