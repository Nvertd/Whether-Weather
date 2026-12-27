// Where the marks on the map of resorts stand at a zoom level. An area is one mark with a number until it is near enough and there is room
// for all its resorts with their names. Then it opens: at their true places if the names fit there, or else in rows around the area's name.
// Only so many names stand on the screen at once: the area nearest to its middle opens first, and those that would be too many stay a number.
const OPENS = 9, ASKED = 6; // px for each unit of the map. Farther out than this, no area opens. The second is for one that was tapped or searched for
const MOST = 34, SHARE = 27; // names on the screen at once: at most so many, and on smaller screens one for so many px of its side (14 on a phone)
const STAYS = 0.3; // how much farther from the middle an open area may be than a closed one and still come first, in halves of the screen
const ROW = 25, DOT = 9, DISC = 15; // px: from row to row, and the radius of a mark without and with a number
const APART = [26, 32]; // px between two marks: nearer than the first they join, farther than the second they part. In between they stay as they are
const SHIFTS = [[0, 0], [0, -40], [0, 40], [-60, 0], [60, 0], [0, -80], [0, 80], [-60, -50], [60, -50], [-60, 50], [60, 50]]; // px that an open area may move away from others

const mean = (some, k) => some.reduce((sum, p) => sum + p[k], 0) / some.length;
const meets = (a, b, gap = 0) => a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap && a[3] > b[1] - gap;
const around = (x, y, r) => [x - r, y - r, x + r, y + r];
const move = ([a, b, c, d], x, y) => [a + x, b + y, c + x, d + y];
export const bounds = (rooms) => [0, 1, 2, 3].map((k) => Math[k < 2 ? "min" : "max"](...rooms.map((a) => a[k])));
/** Where a name can stand beside its mark: right, left, below or above. `w` is the width of the name. */
const spots = (r, w) => [[r + 4, -10], [-r - 4 - w, -10], [-w / 2, r + 3], [-w / 2, -r - 23]];
const spotRoom = (x, y, [dx, dy], w) => [x + dx, y + dy, x + dx + w, y + dy + 20];

/** The resorts { r, x, y } in units: an area with all its resorts, or one alone. */
export function unitsOf(points) {
  const units = new Map();
  for (const p of points) { const key = p.r.area || p.r.name; units.set(key, [...(units.get(key) ?? []), p]); }
  return [...units].map(([key, members]) => ({ key, members, x: mean(members, "x"), y: mean(members, "y") }));
}

/** The ways to open an area, best first. Each has marks { p, x, y, label } around the middle of the area, the place of its name `hub`, and the `rooms` that it takes. */
function* waysOf(unit, k, wide, screen) {
  const { members, key } = unit, half = wide(key) / 2 + 9, hubRoom = (x, y) => [x - half, y - 12, x + half, y + 12];
  const near = natural(unit, k, wide, hubRoom);
  if (near) yield near;
  const byY = (a, b) => a.y - b.y || a.x - b.x, across = [...members].sort((a, b) => a.x - b.x), cut = Math.ceil(members.length / 2), off = half + 20;
  const column = (some, x, left) => [...some].sort(byY).map((p, i) => ({ p, x, y: (i - (some.length - 1) / 2) * ROW, label: spots(DOT, wide(p.r.name))[left ? 1 : 0] }));
  const both = (gap) => [...column(across.slice(0, cut), -gap, true), ...column(across.slice(cut), gap, false)], high = (cut * ROW) / 2 + 16;
  const beside = [["right", () => column(members, off, false), [0, 0]], ["left", () => column(members, -off, true), [0, 0]]];
  const sides = [["both", () => both(off), [0, 0]], ["below", () => both(16), [0, -high]], ["above", () => both(16), [0, high]]];
  for (const [name, make, hub] of members.length < 6 ? [...beside, ...sides] : [...sides, ...(members.length < 10 ? beside : [])]) {
    const marks = make(), rooms = [hubRoom(...hub), ...marks.flatMap((m) => [around(m.x, m.y, DOT), spotRoom(m.x, m.y, m.label, wide(m.p.r.name))])], all = bounds(rooms);
    if (all[2] - all[0] > screen.w - 6 || all[3] - all[1] > screen.h - 6) continue;
    for (const [x, y] of SHIFTS) yield { id: `${name} ${x} ${y}`, marks: marks.map((m) => ({ ...m, x: m.x + x, y: m.y + y })), hub: [hub[0] + x, hub[1] + y], rooms: rooms.map((a) => move(a, x, y)) };
  }
}
/** Every resort at its true place, if all the names fit. */
function natural({ members, x, y }, k, wide, hubRoom) {
  const at = members.map((p) => ({ p, x: (p.x - x) * k, y: (p.y - y) * k })), dots = at.map((m) => around(m.x, m.y, DOT)), taken = [];
  if (dots.some((a, i) => dots.some((b, j) => j > i && meets(a, b, 2)))) return null;
  const free = (room, own) => !dots.some((d, i) => i !== own && meets(room, d)) && !taken.some((t) => meets(room, t, 1));
  const hub = [0, -24, 24, -48, 48, -72, 72].map((dy) => [0, dy]).find(([dx, dy]) => free(hubRoom(dx, dy)));
  if (!hub) return null;
  taken.push(hubRoom(...hub));
  const marks = at.map((m, i) => {
    const w = wide(m.p.r.name), label = spots(DOT, w).find((s) => free(spotRoom(m.x, m.y, s, w), i));
    if (label) taken.push(spotRoom(m.x, m.y, label, w));
    return { ...m, label };
  });
  return marks.every((m) => m.label) ? { id: "natural", marks, hub, rooms: [...dots, ...taken] } : null;
}

/** All marks at a zoom of `k` px for each unit: { key, members, x, y, dx, dy, label }, which stand dx and dy px from the place x, y on the map, and the names
    of the open areas `hubs`: { key, name, x, y, dx, dy, rooms }. `wide` tells how wide a name is, and `nameFor` names several resorts. `old` is the
    result before this one. What it shows stays a little longer, so that nothing flickers between two states. `mid` is the place { x, y } in the middle of
    the screen, and without it nothing is too many. `asked` is the key of an area that was tapped or searched for: it comes before all others. */
export function layout(units, k, screen, wide, nameFor, old, mid, asked) {
  const groups = [];
  for (const u of units) {
    const g = groups.find((o) => Math.hypot((o.units[0].x - u.x) * k, (o.units[0].y - u.y) * k) < APART[old && old.home.get(u.key) === old.home.get(o.units[0].key) ? 1 : 0]);
    if (g) g.units.push(u); else groups.push({ units: [u] });
  }
  const home = new Map();
  for (const g of groups) {
    const members = g.units.flatMap((u) => u.members);
    Object.assign(g, { members, x: mean(members, "x"), y: mean(members, "y"), r: members.length > 1 ? DISC : DOT, name: members.length > 1 ? nameFor(members.map((p) => p.r)) : members[0].r.name });
    for (const u of g.units) home.set(u.key, g.units[0].key);
  }
  const rel = (g, o) => [(g.x - o.x) * k, (g.y - o.y) * k], reach = Math.max(screen.w, screen.h) + 300; // farther apart than this, two marks don't matter to each other
  const off = (p) => (mid ? [Math.abs(p.x - mid.x) * k * 2 / screen.w, Math.abs(p.y - mid.y) * k * 2 / screen.h] : [0, 0]); // from the middle, 1 is at the edge of the screen
  const seen = (g, edge) => [g, ...g.members].some((p) => Math.max(...off(p)) < edge);
  const most = mid ? Math.min(MOST, Math.round(Math.sqrt(screen.w * screen.h) / SHARE)) : Infinity, atFirst = groups.filter((g) => seen(g, 1)).length;
  const wants = groups.filter((g) => g.units.length === 1 && g.members.length > 1).map((g) => { const { key } = g.units[0]; return { g, key, was: old?.way.get(key), far: key === asked ? -1 : Math.hypot(...off(g)) }; })
    .filter(({ g, key, was }) => k >= (key === asked ? ASKED : OPENS) * (was ? 0.88 : 1) && (key === asked || seen(g, was ? 1.4 : 1.1)));

  /** Opens areas one after the other, each if it fits beside those before it. */
  function open(order) {
    const opened = [], shut = new Set(groups), way = new Map();
    let names = atFirst;
    for (const { g, key, was } of order) {
      const more = names + g.members.length;
      if (key !== asked && opened.length && more > most * (was ? 1.15 : 1)) continue; // the first one may always open
      const others = [...shut].filter((o) => o !== g).map((o) => ({ o, at: rel(o, g) })).filter(({ at }) => Math.abs(at[0]) < reach && Math.abs(at[1]) < reach);
      const rooms = opened.flatMap(({ g: o, way: { rooms } }) => { const at = rel(o, g); return Math.abs(at[0]) < reach && Math.abs(at[1]) < reach ? rooms.map((a) => move(a, ...at)) : []; });
      const discs = others.map(({ o, at }) => around(...at, o.r));
      // The names around it keep a place, where they have one.
      const labels = others.map(({ o, at }, i) => spots(o.r, wide(o.name)).map((s) => spotRoom(...at, s, wide(o.name))).filter((a) => !rooms.some((b) => meets(a, b)) && !discs.some((d, j) => j !== i && meets(a, d)))).filter((free) => free.length);
      const fits = (w, gap) => !w.rooms.some((a) => discs.some((d) => meets(a, d, gap)) || rooms.some((b) => meets(a, b, gap))) && labels.every((free) => free.some((a) => !w.rooms.some((b) => meets(a, b))));
      let pick = null, stays = null;
      for (const w of waysOf(g.units[0], k, wide, screen)) {
        if (was && w.id === was) { if (fits(w, 0)) { stays = w; break; } }
        else if (!pick && fits(w, was && w.id !== "natural" ? 2 : 14)) { pick = w; if (!was || w.id === "natural") break; }
      }
      const best = stays ?? pick;
      if (!best) continue;
      shut.delete(g);
      opened.push({ g, way: best });
      names = more;
      way.set(key, best.id);
    }
    return { opened, shut, way };
  }
  // Those that are open keep their turn, then come the others from the middle outwards. One that stays shut although it is clearly nearer to the middle than an open one goes first, if that opens it.
  const turn = new Map([...(old?.way.keys() ?? [])].map((key, i) => [key, i]));
  let order = wants.sort((a, b) => (turn.get(a.key) ?? 1e9) - (turn.get(b.key) ?? 1e9) || a.far - b.far || b.g.members.length - a.g.members.length), now = open(order);
  if (mid) for (const late of order.filter(({ key }) => !now.way.has(key)).sort((a, b) => a.far - b.far).slice(0, 2)) {
    if (now.way.has(late.key) || !order.some((o) => now.way.has(o.key) && o.far > late.far + STAYS)) continue;
    const before = order.filter((o) => o !== late && o.far <= late.far + STAYS), other = [...before.filter((o) => now.way.has(o.key)), late, ...order.filter((o) => o !== late && !(before.includes(o) && now.way.has(o.key)))], then = open(other);
    if (then.way.has(late.key)) { order = other; now = then; }
  }
  const { opened, shut, way } = now;
  const marks = [], hubs = [];
  for (const { g, way: { id, marks: some, hub, rooms } } of opened) {
    for (const { p, x, y, label } of some) marks.push(id === "natural" ? { key: p.r.name, members: [p], x: p.x, y: p.y, dx: 0, dy: 0, label } : { key: p.r.name, members: [p], x: g.x, y: g.y, dx: x, dy: y, label });
    hubs.push({ key: `area ${g.units[0].key}`, name: g.units[0].key, x: g.x, y: g.y, dx: hub[0], dy: hub[1], rooms, members: g.members });
  }
  const placed = []; // the names of the others, each where it covers nothing
  for (const g of shut) {
    const long = wide(g.name), close = (o) => Math.abs((o.x - g.x) * k) < reach && Math.abs((o.y - g.y) * k) < reach;
    const taken = [...opened.filter(({ g: o }) => close(o)).flatMap(({ g: o, way: { rooms } }) => rooms.map((a) => move(a, ...rel(o, g)))), ...[...shut].filter((o) => o !== g && close(o)).map((o) => around(...rel(o, g), o.r)), ...placed.filter(({ g: o }) => close(o)).map(({ g: o, room }) => move(room, ...rel(o, g)))];
    const label = spots(g.r, long).find((s) => !taken.some((t) => meets(spotRoom(0, 0, s, long), t)));
    if (label) placed.push({ g, room: spotRoom(0, 0, label, long) });
    marks.push({ key: g.members.map((p) => p.r.name).join("|"), members: g.members, name: g.name, x: g.x, y: g.y, dx: 0, dy: 0, label });
  }
  return { marks, hubs, home, way };
}
