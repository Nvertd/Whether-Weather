// The map on the resort page: a world without an edge that zooms smoothly. js/spread.js says where the marks stand at each zoom level.
// When that changes, they glide to their new places. Thin lines tie the resorts of an open area to its name.
import { SIZE, TOP, BOTTOM, LAND, BORDERS } from "./world-ac48c5b23e.js";
import { icon } from "./icons-91c7474d6d.js";
import { t } from "./lang-c0a8f30c3c.js";
import { nameFor } from "./areas-dc60645c50.js";
import { bounds, layout, unitsOf } from "./spread-d0fa998131.js";
import { startRelief } from "./relief-21d94c0503.js";

const north = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
/** Where a [latitude, longitude] is on the map, in its own units. */
export const onMap = ([lat, lon]) => [((lon + 180) / 360) * SIZE, ((north(TOP) - north(lat)) / (2 * Math.PI)) * SIZE];
const HIGH = onMap([BOTTOM, 0])[1], NEAREST = 60, CLEAR = 28; // px for each unit when fully zoomed in, and the most that a search goes to by itself
const STEP = 2.2, GLIDE = 90, CHANGE = 260; // how much a button zooms, ms in which the wheel's zoom covers most of its way, and ms in which marks move to new places

const CREDIT = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://openskimap.org/">OpenSkiMap</a>';

const WORLD = `<g><path class="land" d="${LAND}"/><path class="borders" d="${BORDERS}"/></g>`;
/** The same place on the endless map, on the copy of the world that is nearest to `to`. */
const nearTo = (x, to) => x - Math.round((x - to) / SIZE) * SIZE;

/** Fills `box` with the map. `list` holds the resorts, and those with an `id` can be opened. Returns { show(resorts, near, hits) }. */
export function startMap(box, list) {
  box.innerHTML = `<svg aria-hidden="true">${WORLD}${WORLD}<g class="japan"></g></svg><canvas aria-hidden="true"></canvas><svg class="water" aria-hidden="true"><g></g></svg><svg class="fan" aria-hidden="true"></svg><div class="marks"></div><div class="marks hubs" aria-hidden="true"></div>
    <div class="views"><button class="iconbtn" data-zoom="${STEP}" aria-label="${t("Closer")}">${icon("plus")}</button><button class="iconbtn" data-zoom="${1 / STEP}" aria-label="${t("Farther")}">${icon("minus")}</button><button class="iconbtn" data-zoom="0" aria-label="${t("Whole world")}">${icon("globe")}</button></div><div class="from"><span>${CREDIT}</span><details class="info up"><summary class="iconbtn" aria-label="${t("Map credits")}">${icon("info")}</summary><div class="note"><p>${t("Resorts: {source}", { source: CREDIT })}</p><p>${t("Lakes and rivers: OpenStreetMap, through {source}. Coast and borders: Natural Earth", { source: '<a href="https://overturemaps.org/">Overture Maps</a>' })}</p><p>Mountains: made with Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved</p></div></details></div>`;
  const svg = box.querySelector("svg"), marks = box.querySelector(".marks"), hubs = box.querySelector(".hubs"), fan = box.querySelector(".fan"), water = box.querySelector(".water");
  const relief = startRelief(svg.querySelector(".japan"), box.querySelector("canvas"), water.firstElementChild, () => run());
  let shown = list, hits = list, view = null, aim = null, asked = ""; // view: the middle { x, y } in map units, and k pixels for each unit. aim: the view that a glide ends at. asked: the area that was tapped or searched for

  const least = () => Math.max((box.clientWidth + 60) / SIZE, box.clientHeight / HIGH);
  function keep({ x, y, k }) { // no farther than the top and bottom. Sideways the world starts again
    k = Math.min(NEAREST, Math.max(least(), k));
    const h = box.clientHeight / k / 2;
    return { k, x: nearTo(x, SIZE / 2), y: Math.min(HIGH - h, Math.max(h, y)) };
  }
  /** Places from west to east, starting after the widest gap, so that they are close together across the edge of the world too. */
  function close(xs) {
    const all = [...xs].sort((a, b) => a - b), gaps = all.map((x, i) => x - (all[i - 1] ?? all.at(-1) - SIZE)), first = all[gaps.indexOf(Math.max(...gaps))];
    return xs.map((x) => (x < first ? x + SIZE : x));
  }
  /** The view that holds these resorts. */
  function around(resorts) {
    const at = resorts.map((r) => onMap(r.at)), xs = close(at.map((p) => p[0])), ys = at.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const room = Math.min((box.clientWidth - 170) / (x1 - x0 || 1e-6), (box.clientHeight - 90) / (y1 - y0 || 1e-6));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: resorts.length > 1 ? room : 1.2 }; // one alone shows with its country
  }

  /** The width of a name with its background. */
  const pen = document.createElement("canvas").getContext("2d"), lengths = new Map();
  function wide(name) {
    if (!lengths.has(name)) {
      pen.font = `700 13px ${getComputedStyle(box).fontFamily}`;
      lengths.set(name, pen.measureText(name).width + 12);
    }
    return lengths.get(name);
  }
  document.fonts?.ready.then(() => { lengths.clear(); plan = null; draw(); }); // measured again with the right font

  const placeOf = (r) => { const [x, y] = onMap(r.at); return { r, x, y }; };
  const screen = () => ({ w: box.clientWidth, h: box.clientHeight });
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const fingers = new Map(); // where each one is that touches the map, and the mouse while its button is down
  let units = unitsOf(shown.map(placeOf)), plan = null, planned = ""; // the layout, and what it was made for
  const live = new Map(); // what is on the screen by key: { el, goal, from, at, start, fade, gone }

  /** The place { x, y } on the screen of something that stands dx and dy px from a place on the map. */
  const onScreen = (o) => ({ x: (nearTo(o.x, view.x) - view.x) * view.k + box.clientWidth / 2 + o.dx, y: (o.y - view.y) * view.k + box.clientHeight / 2 + o.dy });
  const onLand = ({ x, y }) => ({ x: view.x + (x - box.clientWidth / 2) / view.k, y: view.y + (y - box.clientHeight / 2) / view.k, dx: 0, dy: 0 });
  const same = (a, b) => a.x === b.x && a.y === b.y && a.dx === b.dx && a.dy === b.dy;

  function makeMark({ members, name }) {
    const { r } = members[0], many = members.length > 1, ready = members.some((m) => m.r.id), el = document.createElement(many || r.id ? "button" : "span");
    el.className = `mark${ready ? "" : " soon"}${many ? " many" : ""}`;
    el.innerHTML = `<i${members.length > 99 ? ' class="much"' : ""}>${many ? members.length : ""}</i><b>${many ? name : r.name}</b>`;
    if (many) { el.setAttribute("aria-label", t("{n} resorts, {area}. Show them", { n: members.length, area: name })); el.members = members.map((m) => m.r); }
    else if (r.id) el.dataset.resort = r.id;
    else el.dataset.tip = t("Not available yet");
    marks.append(el);
    return { el };
  }
  function makeHub({ name }) {
    const el = document.createElement("b"), line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.textContent = name;
    hubs.append(el);
    fan.append(line);
    return { el, line };
  }
  /** Takes over a new layout. What was not there comes out of the mark that held it, and what is gone moves into the mark that holds it now. */
  function take(now) {
    const time = performance.now(), quick = !live.size || calm.matches, old = plan, all = [...now.marks, ...now.hubs];
    const holder = (some, name) => some?.marks.find((m) => m.members.length > 1 && m.members.some((p) => p.r.name === name));
    for (const goal of all) {
      let o = live.get(goal.key);
      const first = goal.members[0].r.name;
      if (!o) {
        const source = holder(old, first);
        o = { ...(goal.rooms ? makeHub(goal) : makeMark(goal)), goal, from: source && !quick ? source : null, start: quick ? -1e9 : time, fade: [quick ? 1 : 0, 1] };
        live.set(goal.key, o);
      } else if (o.gone || !same(o.goal, goal)) Object.assign(o, { from: onLand(o.at), start: quick ? -1e9 : time, fade: [o.alpha, 1], gone: false });
      o.goal = goal;
    }
    const keys = new Set(all.map((g) => g.key));
    for (const [key, o] of live) {
      if (keys.has(key) || o.gone) continue;
      const into = holder(now, o.goal.members[0].r.name);
      Object.assign(o, { gone: true, from: onLand(o.at), goal: { ...o.goal, ...(into && o.goal.members.length < into.members.length ? { x: into.x, y: into.y, dx: 0, dy: 0 } : {}) }, start: quick ? -1e9 : time, fade: [o.alpha, 0] });
    }
  }

  /** Draws the map and its marks. Tells whether something still moves. */
  function draw() {
    const { w, h } = screen(), time = performance.now();
    if (!w || !h) return false;
    view = keep(view ?? { ...around(list), k: 0 });
    for (const el of [svg, water]) el.setAttribute("viewBox", `${view.x - w / view.k / 2} ${view.y - h / view.k / 2} ${w / view.k} ${h / view.k}`);
    const over = view.x - w / view.k / 2 < 0 ? -SIZE : view.x + w / view.k / 2 > SIZE ? SIZE : 0, again = svg.children[1]; // the second world stands where the first one ends
    again.style.display = over ? "" : "none";
    again.setAttribute("transform", `translate(${over} 0)`);
    const mid = aim ?? view, wish = [view.k, w, h, Math.round((mid.x * mid.k) / 24), Math.round((mid.y * mid.k) / 24), asked].join(" "); // moved by some px, the areas in the middle can be others
    if (!plan || wish !== planned) {
      const now = layout(units, view.k, { w, h }, wide, nameFor, plan ?? undefined, mid, asked);
      for (const o of live.values()) o.at ??= onScreen(o.goal);
      take(now);
      plan = now;
      planned = wish;
    }
    let busy = relief(view, w, h);
    for (const [key, o] of live) {
      const t = Math.min(1, (time - o.start) / CHANGE), e = 1 - (1 - t) ** 3, to = onScreen(o.goal);
      if (t < 1) busy = true;
      o.alpha = o.fade[0] + (o.fade[1] - o.fade[0]) * e;
      if (o.gone && t >= 1 && !fingers.size) { // a browser can lose a finger whose mark is taken off the page. Until it is lifted, the mark is only invisible
        o.el.remove(); o.line?.remove(); live.delete(key); continue;
      }
      const from = o.from && t < 1 ? onScreen(o.from) : to;
      o.at = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      const dim = o.goal.members.some((m) => hits.includes(m.r)) ? 1 : 0.5;
      o.el.style.transform = `translate(${o.at.x.toFixed(1)}px, ${o.at.y.toFixed(1)}px)${o.line ? " translate(-50%, -50%)" : ""}`;
      o.el.style.opacity = o.alpha * dim;
      o.el.classList.toggle("gone", Boolean(o.gone));
      if (o.line) continue;
      const { label } = o.goal, name = o.el.lastChild;
      name.style.opacity = label ? "" : 0;
      if (label) name.style.transform = `translate(${label[0].toFixed(1)}px, ${label[1].toFixed(1)}px)`;
    }
    for (const o of live.values()) {
      if (!o.line) continue;
      const ends = o.goal.members.map((m) => live.get(m.r.name)?.at).filter(Boolean);
      o.line.setAttribute("d", ends.map((p) => `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${o.at.x.toFixed(1)} ${o.at.y.toFixed(1)}`).join(""));
      o.line.style.opacity = o.alpha * 0.55;
    }
    return busy;
  }

  /* One loop moves the view and the marks: `mover` changes the view for a frame and tells whether it goes on. */
  let mover = null, frame = 0, last = 0;
  function tick(time) {
    frame = 0;
    if (mover && !mover(time, Math.min(50, time - last))) mover = null;
    last = time;
    if (draw() || mover) run();
  }
  function run(next = mover) {
    mover = next;
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const stop = () => { mover = aim = null; };
  /** Glides to a view. */
  function go(to) {
    to = keep(to);
    if (view) to.x = nearTo(to.x, view.x); // the short way round
    if (!view || calm.matches) { stop(); view = to; if (draw()) run(); return; }
    const from = view, start = performance.now();
    aim = to;
    run((time) => {
      const t = Math.min(1, Math.max(0, (time - start) / 450)), e = t * t * (3 - 2 * t), k = from.k * (to.k / from.k) ** e;
      const part = Math.abs(to.k - from.k) < 1e-9 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / to.k); // the target stays in sight
      view = { k, x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
      if (t === 1) aim = null;
      return t < 1;
    });
  }
  /** Goes to these resorts, as near as all their names are in sight. When they are one area, it goes to where that is open. */
  function focus(resorts) {
    const to = around(resorts), all = unitsOf(shown.map(placeOf)), [one] = all.filter((u) => u.members.some((m) => m.r === resorts[0]));
    const area = resorts.every((r) => one.members.some((m) => m.r === r)) && one.members.length > 1 && one.key;
    asked = area || "";
    if (resorts.length < 2) return go(to);
    const { w, h } = screen(), start = Math.min(CLEAR, to.k);
    const tries = [...Array(28).keys()].flatMap((i) => (i ? [start / 1.06 ** i, area ? start * 1.06 ** i : 0] : [start])).filter((k) => k > least() && k <= NEAREST);
    for (const k of tries) {
      const { marks: some, hubs: open } = layout(all, k, { w, h }, wide, nameFor, undefined, to, asked);
      if (area && !open.some((o) => o.name === area)) continue;
      const rooms = some.filter((m) => m.members.some((p) => resorts.includes(p.r))).map((m) => {
        const x = m.x * k + m.dx, y = m.y * k + m.dy, long = m.label ? wide(m.name ?? m.members[0].r.name) : 0, [dx, dy] = m.label ?? [0, 0];
        return [Math.min(x - 15, x + dx), Math.min(y - 15, y + dy), Math.max(x + 15, x + dx + long), Math.max(y + 15, y + dy + 20)];
      });
      for (const o of open) if (o.members.some((p) => resorts.includes(p.r))) { const x = o.x * k + o.dx, y = o.y * k + o.dy, half = wide(o.name) / 2 + 2; rooms.push([x - half, y - 12, x + half, y + 12]); }
      const [x0, y0, x1, y1] = bounds(rooms);
      if (x1 - x0 <= w - 4 && y1 - y0 <= h - 4) return go({ x: (x0 + x1) / 2 / k, y: (y0 + y1) / 2 / k, k });
    }
    go(to);
  }
  /** Zooms while the place under a point of the box stays there. */
  function zoomAt(by, px, py) {
    const k = Math.min(NEAREST, Math.max(least(), view.k * by)), dx = px - box.clientWidth / 2, dy = py - box.clientHeight / 2;
    return { k, x: view.x + dx / view.k - dx / k, y: view.y + dy / view.k - dy / k };
  }
  /** The wheel and the trackpad set a goal, and the zoom runs after it. */
  let goal = 0;
  function wheel(by, px, py) {
    aim = null;
    goal = Math.min(NEAREST, Math.max(least(), (mover?.wheel ? goal : view.k) * by));
    if (calm.matches) { view = zoomAt(by, px, py); if (draw()) run(); return; }
    run(Object.assign((_, passed) => {
      const rest = goal / view.k, done = Math.abs(Math.log(rest)) < 0.002;
      view = keep(zoomAt(done ? rest : rest ** (1 - Math.exp(-passed / GLIDE)), px, py));
      return !done;
    }, { wheel: true }));
  }

  // The credit folds into its button after a while or once the map is moved. OpenStreetMap's guidelines allow both: https://osmfoundation.org/wiki/Attribution
  const fold = () => box.querySelector(".from").classList.add("folded");
  new IntersectionObserver((seen, watch) => { if (seen.some((s) => s.isIntersecting)) { watch.disconnect(); setTimeout(fold, 6000); } }).observe(box);
  box.addEventListener("click", (e) => {
    const by = e.target.closest("[data-zoom]")?.dataset.zoom, mark = e.target.closest(".many");
    if (by || mark) fold();
    if (by === "0") asked = "";
    if (by === "0") go({ ...around(list), k: 0 });
    else if (by) go(zoomAt(+by, box.clientWidth / 2, box.clientHeight / 2));
    else if (mark) { const to = around(mark.members); if (mark.members.every((r) => r.area && r.area === mark.members[0].area)) focus(mark.members); else go({ ...to, k: Math.max(to.k, view.k * 1.5) }); } // always nearer than before
  });
  box.addEventListener("wheel", (e) => {
    e.preventDefault(); // the page never scrolls from here
    fold();
    const at = box.getBoundingClientRect();
    const px = e.deltaY * (e.deltaMode ? 30 : 1); // some browsers count lines
    wheel(Math.exp(-Math.max(-150, Math.min(150, px)) / (e.ctrlKey ? 100 : 280)), e.clientX - at.x, e.clientY - at.y); // a pinch on a trackpad comes with ctrlKey and small numbers
  }, { passive: false });
  box.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // for iPhones, next to `touch-action`
  // Fingers work the same wherever they start, on a mark too. A mark only takes a tap: one finger that stays in its place.
  let dragged = false;
  const drag = () => {
    dragged = true;
    for (const id of fingers.keys()) try { box.setPointerCapture(id); } catch { /* it was lifted in this moment */ }
  };
  box.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".views, .from")) return;
    stop();
    if (!fingers.size) dragged = false;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size > 1) drag();
  });
  box.addEventListener("pointermove", (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], here = [e.clientX, e.clientY];
    if (!dragged) {
      if (Math.hypot(here[0] - old[0], here[1] - old[1]) < (e.pointerType === "mouse" ? 3 : 8)) return; // js/taps.js takes less than 8 px for a tap
      drag();
      fingers.set(e.pointerId, here); // the map starts from here, without a jump
      return;
    }
    fingers.set(e.pointerId, here);
    stop();
    fold();
    const share = other ? 2 : 1; // with two fingers, each moves the map by half
    view = { ...view, x: view.x - (here[0] - old[0]) / view.k / share, y: view.y - (here[1] - old[1]) / view.k / share };
    if (other) {
      const at = box.getBoundingClientRect(), far = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1;
      view = zoomAt(far(here) / far(old), (here[0] + other[0]) / 2 - at.x, (here[1] + other[1]) / 2 - at.y);
    }
    run();
  });
  // On the whole page, so that no finger is missed that is lifted elsewhere
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => { if (fingers.delete(e.pointerId) && !fingers.size) run(); });
  box.addEventListener("click", (e) => { if (dragged && !e.target.closest(".views, .from")) e.stopPropagation(); }, { capture: true }); // the end of a drag is no tap
  new ResizeObserver(() => { if (draw()) run(); }).observe(box);

  return {
    /** Shows only these resorts, from near by or on the whole world. Those that are not in `found` are paler. */
    show(resorts, near, found = resorts) {
      shown = resorts; hits = found;
      units = unitsOf(shown.map(placeOf));
      planned = "";
      if (box.clientWidth) { if (draw()) run(); if (resorts.length) near ? focus(resorts) : go({ ...around(list), k: 0 }); }
    },
  };
}
