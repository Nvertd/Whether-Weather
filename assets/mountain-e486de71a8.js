// The mountain in 3D, with the weather of each altitude beside it.
// The lines to the labels are drawn in the scene, so that the mountain covers what is behind it.
// The labels are plain buttons. Without WebGL or the model they show as a list.
import * as T from "./three-60d70deb82.js";
import { t } from "./lang-7834c5b664.js";
import { windColor } from "./scales-8540cd4df2.js";
import { readModel } from "./pack-a146277cbe.js";
import { LIFT_COLORS } from "./liftview-96ac520edb.js";

const COLORS = {
  dark: { sky: "#e6eefb", ground: "#4a4d55" },
  light: { sky: "#ffffff", ground: "#aab3c4" },
};
const PAINT = { trees: "#070e0a", forest: "#13271c" }; // the trees, and the ground between the runs that they stand on. The runs have the model's own color, and a resort can set all three: see `arrange`
const PARTS = { trees: "trees", forest: "terrain", runs: "runs" }; // which part of the model has which color
const OPENING = 1000; // ms that the lift view takes to open or close
const REACH = { turn: (40 * Math.PI) / 180, tilt: (20 * Math.PI) / 180 }; // how far the mountain can be turned from the first view
const FREE = { turn: (50 * Math.PI) / 180, tilt: (30 * Math.PI) / 180 }; // the same in the lift view, where it stays as it is left
const FADE = 0.06; // how far in from the edge of the picture the gray of linked areas fades, in parts of its width
const SIDE = 0.03, LINKED = 0.14; // the margin around an area that is shown alone, in parts of its longer side, and what the sides get on top where linked areas go on
const OPENS_AT = 0.9; // how much of its room the mountain takes when the lift view opens
const CLOSEST = 6; // how many times larger the lift view can be made
const LOOSE = (12 * Math.PI) / 180; // how far two fingers can twist before the lift view turns with them
const TURN = 1.2 * Math.PI; // how far a drag as long as the view is high would turn it without that limit

const pause = () => new Promise((go) => setTimeout(go)); // lets the forecast show in between
/**
 * Starts the 3D view in `box`, which already holds the labels ([data-band]), tags (.tag-snow, .tag-zero, .tag-wind), a .compass, and a .body for the sun. Returns { update, theme, show, openLifts and more }.
 * `file` is the promise of the packed model. `step` hears what it is busy with. `plain` leaves out what asks most of a phone: smooth edges and sharp pixels.
 */
export async function startMountain(box, resort, file, { step: busy = () => {}, plain = false } = {}) {
  busy(t("loading the model"));
  const data = await file;
  await pause();
  busy(t("reading the model"));
  const { asset, parts: shapes } = readModel(data);
  await pause();
  busy(t("starting the graphics"));
  const renderer = new T.WebGLRenderer({ antialias: !plain, alpha: true });
  await pause();
  busy(t("building the mountain"));
  renderer.setPixelRatio(plain ? 1 : Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  const { extras = {}, copyright = "" } = asset;
  const up = extras.vertical_scale ?? 1; // the model's height is altitude times this
  const [lat0, lon0] = extras.origin_lat_lon, [perLat, perLon] = extras.meters_per_degree_lat_lon;
  const place = ([lat, lon]) => [(lon - lon0) * perLon, (lat0 - lat) * perLat]; // x east, z south

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 100, 40000);
  const hemi = new T.HemisphereLight("#fff", "#555", 1.6), sun = new T.DirectionalLight("#fff4e2", 2.4);
  const model = new T.Group();
  for (const { name, extras: facts, color, double, position, index } of shapes) {
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.BufferAttribute(position, 3));
    shape.setIndex(new T.BufferAttribute(index, 1));
    const side = double ? T.DoubleSide : T.FrontSide;
    const mesh = new T.Mesh(shape, name === "trees" || name === "terrain" ? new T.MeshLambertMaterial({ side, flatShading: true }) // without the gloss, which would turn so dark a green gray
      : new T.MeshStandardMaterial({ color: new T.Color(...color), roughness: 0.95, metalness: 0, side, flatShading: true }));
    mesh.name = name;
    mesh.userData = facts ?? {};
    model.add(mesh);
  }
  scene.add(model, hemi, sun);
  const skins = Object.fromEntries(Object.entries(PARTS).map(([key, name]) => [key, model.getObjectByName(name)?.material]));
  const tints = Object.fromEntries(["dark", "light"].map((theme) => [theme, { ...PAINT, runs: `#${skins.runs?.color.getHexString() ?? "ffffff"}` }]));
  let themed = "dark";
  const tint = () => { for (const [key, skin] of Object.entries(skins)) skin?.color.set(tints[themed][key]); };
  model.updateMatrixWorld(true);
  const terrain = model.getObjectByName("terrain");

  /* The snow line and the freezing level are drawn on the ground itself, in the shader. The cut sides of the model have none, and neither have slopes that face away from the first viewpoint, so that no line runs round the back. */
  const FRONT = new T.Vector3(1, 0, 0), AWAY = 0.32; // FRONT is where the first view looks from
  const lines = { uFront: { value: FRONT }, uSnow: { value: -1e6 }, uZero: { value: -1e6 }, uSnowColor: { value: new T.Color() }, uZeroColor: { value: new T.Color() } };
  /* On a mountain that several linked resorts share, the parts of the others can turn gray. `own` tells for each cell of the model's grid whether it belongs to this resort. */
  const { areas } = extras, others = { uOwn: { value: null }, uCells: { value: null }, uGray: { value: 0 }, uFaint: { value: [0, 0] }, uEdge: { value: [0, 0, 1, 1] } }; // uFaint: how much of its light the gray keeps, and how much it gets. uEdge: the left, lower, right and upper end of the picture in its dots, where the gray and the cut sides fade out
  const own = areas && new Uint8Array(areas.wide * areas.high); // 255 for each cell of this resort
  if (areas) {
    const mine = areas.ids.indexOf(resort.id);
    for (let i = 0, at = 0; i < areas.cells.length; i += 2) own.fill(areas.cells[i + 1] === mine ? 255 : 0, at, at += areas.cells[i]);
    const map = new T.DataTexture(own, areas.wide, areas.high, T.RedFormat);
    map.magFilter = map.minFilter = T.LinearFilter;
    map.unpackAlignment = 1; // its rows can have any length
    map.needsUpdate = true;
    others.uOwn.value = map;
    others.uCells.value = [areas.x, areas.z, areas.wide * areas.step, areas.high * areas.step];
  }
  const drawn = new Set();
  const lifting = { uLifts: { value: 0 } }; // 1 in the lift view, which has no such lines
  for (const name of ["terrain", "base", "runs", "trees"]) {
    model.getObjectByName(name)?.traverse((o) => {
      if (!o.isMesh) return;
      if (drawn.has(o.material)) return;
      drawn.add(o.material);
      o.material.customProgramCacheKey = () => `${name}${areas ? " shared" : ""}`;
      o.material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, lines, lifting, areas && others);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vSpot; uniform vec3 uFront; uniform float uSnow, uZero; uniform vec3 uSnowColor, uZeroColor; uniform float uLifts;${areas ? " uniform sampler2D uOwn; uniform vec4 uCells; uniform float uGray; uniform vec2 uFaint; uniform vec4 uEdge;" : ""}`)
          .replace("#include <dithering_fragment>", `#include <dithering_fragment>${areas ? `
            vec2 inside = min(gl_FragCoord.xy - uEdge.xy, uEdge.zw - gl_FragCoord.xy) / (${FADE} * (uEdge.z - uEdge.x));
            gl_FragColor *= mix(1.0, smoothstep(0.0, 1.0, inside.x) * smoothstep(0.0, 1.0, inside.y), ${name === "base" ? "uGray" : "other"});` : ""}`)
          .replace("#include <opaque_fragment>", `#include <opaque_fragment>
            ${areas ? `float other = uGray * (1.0 - smoothstep(0.4, 0.6, texture2D(uOwn, (vSpot.xz - uCells.xy) / uCells.zw).r));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)) * uFaint.x + uFaint.y), other);` : ""}
            vec3 bare = gl_FragColor.rgb;
            float px = max(fwidth(vSpot.y), 0.001);
            float a = abs(vSpot.y - uZero) / px, b = abs(vSpot.y - uSnow) / px;
            ${name === "trees" || name === "base" ? "a = b = 99.0;" : `vec3 face = normalize(cross(dFdx(vSpot), dFdy(vSpot)));
            if (dot(face * sign(face.y), uFront) < ${AWAY}) a = b = 99.0;`}
            ${areas ? "if (other > 0.5) a = b = 99.0;" : ""}
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), 0.9 * (1.0 - smoothstep(3.0, 4.5, min(a, b))));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uZeroColor, 1.0 - smoothstep(1.3, 2.3, a));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uSnowColor, 1.0 - smoothstep(1.3, 2.3, b));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, bare, uLifts);`);
      };
    });
  }

  const corners = []; // the triangles of the ground
  terrain.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, v = new T.Vector3(), list = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      list.push(v.clone());
    }
    const index = o.geometry.index, count = index ? index.count : p.count;
    for (let i = 0; i < count; i += 3) corners.push([0, 1, 2].map((k) => list[index ? index.getX(i + k) : i + k]));
  });

  const outline = [];
  terrain.traverse((o) => {
    if (!o.isMesh) return;
    const q = o.geometry.attributes.position;
    for (let i = 0; i < q.count; i += 7) outline.push(new T.Vector3().fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld));
  });

  /** The highest ground within some distance of a point. */
  function outlineTop({ x, z }, reach) {
    let top = -Infinity; // a loop, because handing this many values to Math.max can be too much for a phone
    for (const corner of corners) for (const v of corner) if (v.y > top && Math.hypot(v.x - x, v.z - z) < reach) top = v.y;
    return top;
  }

  /** Points where the ground has this height, to find the end of a line on the screen. */
  function contour(y) {
    const points = [];
    const side = new T.Vector3();
    for (const [a, b, c] of now.corners) {
      side.crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
      if (side.dot(FRONT) * Math.sign(side.y) < AWAY) continue; // the shader leaves these out too
      if ((a.y - y) * (b.y - y) < 0) points.push(a.clone().lerp(b, (y - a.y) / (b.y - a.y)));
    }
    return points;
  }

  /* Where each altitude's label points: its station on the ground. */
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
  const onGround = (at, m) => {
    const [x, z] = place(at);
    ray.set(new T.Vector3(x, 1e5, z), down);
    return new T.Vector3(x, ray.intersectObject(terrain, true)[0]?.point.y ?? m * up, z);
  };
  const spots = resort.bands.map((b) => onGround(b.at, b.m));

  /* Wind: a round arrow close over the middle of the mountain, pointing where the wind goes. */
  let blowing = false; // the wind is known for the hour
  const arrow = (() => {
    const group = new T.Group(), skin = new T.MeshLambertMaterial();
    const shaft = new T.Mesh(new T.CylinderGeometry(38, 38, 330, 28), skin), head = new T.Mesh(new T.ConeGeometry(112, 260, 36), skin);
    shaft.rotation.x = head.rotation.x = -Math.PI / 2; // their long side lies along -z, which is north
    shaft.position.z = 135; head.position.z = -160;
    group.add(shaft, head);
    group.visible = false;
    scene.add(group);
    return { group, skin };
  })();

  /* The lines from the labels to their spots: flat strips that face the viewer, as far away as the spot and much nearer at the label. */
  const LIFT = 150; // drawn this much nearer, so that trees and bumps at a spot don't cut its line
  const strips = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  const LEAN = 3500; // how much nearer the label's end is, so that no slope between the two cuts the line to a spot in view, however the mountain is turned
  strips.frustumCulled = false;
  scene.add(strips);
  const paint = { pin: new T.Color(), rim: new T.Color(), white: new T.Color("#fff") };
  function drawLines() {
    const at = [], color = [], w = box.clientWidth, h = box.clientHeight, v = new T.Vector3();
    for (const { n, dot: [dx, dy], x, y, on } of pins()) {
      const depthAt = (nearer) => {
        v.copy(spots[n]).sub(camera.position);
        return v.setLength(Math.max(500, v.length() - nearer)).add(camera.position).project(camera).z;
      };
      const end = depthAt(LIFT), start = depthAt(LIFT + LEAN);
      const triangles = (list, c, alpha = 1) => {
        for (const [px, py] of list) {
          const part = Math.min(1, Math.max(0, (px - x) / (dx - x || 1))); // from the label to the spot
          v.set((px / w) * 2 - 1, 1 - (py / h) * 2, start + (end - start) * part).unproject(camera);
          at.push(v.x, v.y, v.z); color.push(c.r, c.g, c.b, alpha);
        }
      };
      const bend = x + 14, long = Math.hypot(dx - bend, dy - y) || 1, nx = -(dy - y) / long, ny = (dx - bend) / long;
      const strip = (wide, c, alpha) => { // level for a bit, then on to the spot
        const r = wide / 2, m = r / Math.max(0.3, 1 + ny); // the corner that both parts share
        const [a, b, c1, d, e, f] = [[x, y - r], [x, y + r], [bend - nx * m, y - (1 + ny) * m], [bend + nx * m, y + (1 + ny) * m], [dx - nx * r, dy - ny * r], [dx + nx * r, dy + ny * r]];
        triangles([a, b, c1, b, d, c1, c1, d, e, d, f, e], c, alpha);
      };
      const disc = (r, c) => {
        const edge = (i) => [dx + r * Math.cos((i * Math.PI) / 12), dy + r * Math.sin((i * Math.PI) / 12)];
        for (let i = 0; i < 24; i++) triangles([[dx, dy], edge(i), edge(i + 1)], c);
      };
      strip(on ? 6 : 4.5, paint.rim, 0.8); strip(on ? 3.5 : 2, paint.pin);
      disc(on ? 8 : 6, paint.white); disc(on ? 6 : 4, paint.pin);
    }
    strips.geometry.dispose();
    strips.geometry = new T.BufferGeometry();
    strips.geometry.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    strips.geometry.setAttribute("color", new T.Float32BufferAttribute(color, 4));
  }
  /** The altitudes that show, with their spot on the screen and the side of their box. */
  function pins() {
    const column = box.querySelector(".bands"), right = (el) => column.offsetLeft + el.offsetLeft + el.offsetWidth;
    return spots.map((s, n) => ({ n, shown: labels[n].offsetParent, dot: screen(s), x: right(labels[n]), y: column.offsetTop + labels[n].offsetTop + labels[n].offsetHeight / 2, on: labels[n].getAttribute("aria-pressed") === "true" }))
      .filter((pin) => pin.shown && !box.classList.contains("empty")) // a folded altitude has no line
      .sort((a, b) => a.on - b.on); // the chosen one on top
  }

  /* The sun: on the arc that it draws over the sky that day. Its size and distance are only signs, and the arc is moved so that its middle stands over the middle of the mountain.
     The rule for every model: the middle is the middle of the model's area seen from above, the horizon is low, and the circle is just large enough that the sun never cuts into the ground when it rises or sets, on any day of the year. A larger one would only lift the noon sun far over the mountain. */
  const HALO = 123, AIR = HALO + 60; // the size of the drawn sun, and with some air around it
  const lat = (resort.at[0] * Math.PI) / 180;
  /** From the middle to the sun, in parts of the circle's size: its direction, moved south or north so that the day's way, from the line between sunrise and sunset to the noon sun, has its middle over the middle of the mountain. */
  const wayTo = (h, a) => {
    const season = Math.asin(Math.sin(h) * Math.sin(lat) + Math.cos(h) * Math.cos(lat) * Math.cos(a)); // the sun's declination
    const rise = -Math.max(-1, Math.min(1, Math.sin(season) / Math.cos(lat))), noon = Math.sin(lat - season); // how far south both are
    return new T.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h) - (rise + noon) / 2);
  };
  const ways = []; // where the sun can stand over the year
  for (const season of [-23.4, -12, 0, 12, 23.4]) for (let hour = -180; hour < 180; hour += 5) {
    const d = (season * Math.PI) / 180, t = (hour * Math.PI) / 180, up = Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(t);
    if (up > 0) ways.push(wayTo(Math.asin(up), Math.atan2(-Math.cos(d) * Math.sin(t), Math.cos(lat) * Math.sin(d) - Math.sin(lat) * Math.cos(d) * Math.cos(t))));
  }
  /** The middle and the size of the circle over some of the ground, given as its triangles and points. `scale` is how large the drawn sun is there. */
  function domeOver(corners, points, scale) {
    const heart = { area: 0, x: 0, z: 0 }, air = AIR * scale;
    let y0 = Infinity, y1 = -Infinity;
    for (const [a, b, c] of corners) {
      const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)); // twice the triangle's, which makes no difference here
      heart.area += area; heart.x += (area * (a.x + b.x + c.x)) / 3; heart.z += (area * (a.z + b.z + c.z)) / 3;
      y0 = Math.min(y0, a.y, b.y, c.y); y1 = Math.max(y1, a.y, b.y, c.y);
    }
    return [0, 0.1, 0.2, 0.3].map((part) => { // how high the horizon is, in parts of the model's height
      const crown = new T.Vector3(heart.x / heart.area, y0 + (y1 - y0) * part, heart.z / heart.area), out = new T.Vector3();
      let size = 0;
      for (const v of points) {
        out.copy(v).sub(crown);
        for (const way of ways) {
          const long = way.length(), along = out.dot(way) / long, beside = out.lengthSq() - along * along;
          if (along > 0 && beside < air * air) size = Math.max(size, (along + Math.sqrt(air * air - beside)) / long);
        }
      }
      return { crown, size };
    }).reduce((a, b) => (b.size < a.size ? b : a));
  }

  /* What the view is made for: the whole model, or of a mountain that linked resorts share only this resort's part, while the others are gray. Each has its ground (`corners` and `points`), the middle that it turns around, its top, how large the arrow and the sun are (`scale`), the arrow's place, and the first look (`turn` and `tilt`). */
  function viewOf(corners, points, scale) {
    const span = (k) => corners.reduce(([low, high], [a, b, c]) => [Math.min(low, a[k], b[k], c[k]), Math.max(high, a[k], b[k], c[k])], [Infinity, -Infinity]);
    const [x0, x1] = span("x"), [y0, y1] = span("y"), [z0, z1] = span("z");
    const middle = new T.Vector3((x0 + x1) / 2, y0 + (y1 - y0) * 0.42, (z0 + z1) / 2);
    ray.set(middle.clone().setY(1e5), down);
    const foot = ray.intersectObject(terrain, true)[0]?.point ?? spots[0], near = outlineTop(foot, 280 * scale); // the highest ground that the arrow can touch as it turns
    return { corners, ground: points, outline: [...points, foot.clone().setY(near + 690 * scale)], // the arrow and its label must fit in the view too
      middle, top: y1, long: Math.hypot(x1 - x0, z1 - z0), scale, dome: domeOver(corners, points, scale), arrow: { position: foot.clone().setY(near + 150 * scale), size: 0.85 } };
  }
  const all = viewOf(corners, outline, 1);
  const mine = ({ x, z }) => { const column = Math.floor((x - areas.x) / areas.step), row = Math.floor((z - areas.z) / areas.step); return column >= 0 && row >= 0 && column < areas.wide && row < areas.high && own[row * areas.wide + column] > 0; };
  const part = own && (() => {
    const inside = corners.filter((c) => c.every(mine)), points = inside.flat().filter((_, i) => i % 3 === 0), span = (k) => Math.max(...points.map((v) => v[k])) - Math.min(...points.map((v) => v[k]));
    return points.length ? viewOf(inside, points, Math.hypot(span("x"), span("z")) / all.long) : null;
  })();
  let now = part ?? all;
  const onDome = ({ height, azimuth }) => wayTo((height * Math.PI) / 180, (azimuth * Math.PI) / 180).multiplyScalar(now.dome.size).add(now.dome.crown);
  const DOTS = 60, turned = new T.Matrix4(), disc = {
    ball: new T.Mesh(new T.SphereGeometry(88, 32, 24), new T.MeshBasicMaterial({ color: "#ffc53d" })),
    halo: new T.Mesh(new T.SphereGeometry(HALO, 32, 24), new T.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false })),
    path: new T.InstancedMesh(new T.SphereGeometry(13, 8, 6), new T.MeshBasicMaterial(), DOTS),
  };
  disc.path.frustumCulled = false;
  for (const o of Object.values(disc)) { o.visible = false; scene.add(o); }
  const shown = { wind: true, labels: true, sun: false, lines: true, others: false };
  let sky = null;
  /* The lifts. Their view opens from 0 to 1: the weather goes, the mountain grows, and each lift gets the color of its status, from the bottom up. */
  let amount = 0, lifted = false, moving = 0;
  let cables = []; // { id, color, dashed, parts: [{ skin, plain, points }] }
  let picked = null;
  /** The way of a lift through the air: the middle of its shape in each of a few slices from the bottom to the top. */
  function wayOf(node) {
    const all = [], SLICES = 16;
    node.traverse((o) => {
      const q = o.isMesh && o.geometry.attributes.position;
      for (let i = 0; q && i < q.count; i++) all.push(new T.Vector3().fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld));
    });
    const low = all.reduce((a, b) => (b.y < a.y ? b : a)), high = all.reduce((a, b) => (b.y > a.y ? b : a));
    const dx = high.x - low.x, dz = high.z - low.z, long = dx * dx + dz * dz, slices = Array.from({ length: SLICES }, () => []);
    for (const v of all) slices[Math.min(SLICES - 1, Math.max(0, Math.floor((((v.x - low.x) * dx + (v.z - low.z) * dz) / long) * SLICES)))].push(v);
    const way = slices.filter((s) => s.length).map((s) => s.reduce((a, v) => a.add(v), new T.Vector3()).divideScalar(s.length));
    // The same steps for every lift, so that it can be dashed and drawn part by part
    const steps = Math.max(8, Math.round(Math.sqrt(long) / 45)), even = [];
    for (let i = 0; i <= steps; i++) { const f = (i / steps) * (way.length - 1), k = Math.min(way.length - 2, Math.floor(f)); even.push(way[k].clone().lerp(way[k + 1], f - k)); }
    return even;
  }
  const nodes = new Map();
  model.traverse((o) => { if (o.userData.bottom_m != null) nodes.set(o.name, o); });
  const parts = new Map();
  function partOf(name) {
    if (!nodes.has(name)) return null;
    if (!parts.has(name)) {
      const node = nodes.get(name);
      let skin;
      node.traverse((o) => { if (o.isMesh) o.material = skin ??= o.material.clone(); });
      parts.set(name, { skin, points: wayOf(node) });
    }
    return parts.get(name);
  }
  /** The lifts that have no live status: gray, and fainter in the parts of other resorts while those are gray. */
  function paintLifts() {
    for (const [name, { userData: { area } }] of nodes) {
      const other = area && area !== resort.id;
      if (resort.lifts && !other) continue;
      partOf(name).skin?.color.set(LIFT_COLORS.UNKNOWN);
      if (other && others.uGray.value) partOf(name).skin?.color.multiplyScalar(others.uFaint.value[0]).addScalar(others.uFaint.value[1]);
    }
  }
  const ropes = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  ropes.frustumCulled = false;
  ropes.visible = false;
  scene.add(ropes);
  // A small house at both ends of each lift, as large on the screen from near and from far.
  const HOUSE = 7, ENDS = 64; // its width in pixels, and how many there can be
  const houses = [[new T.CylinderGeometry(0.71, 0.71, 0.8, 4), 0.4], [new T.ConeGeometry(0.92, 0.55, 4), 1.05]].map(([shape, lift]) => {
    const mesh = new T.InstancedMesh(shape.rotateY(Math.PI / 4).translate(0, lift, 0), new T.MeshLambertMaterial(), ENDS);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  function drawHouses(grown) {
    const spot = new T.Matrix4(), v = new T.Vector3(), roof = new T.Color();
    let n = 0;
    for (const c of cables) for (const { points } of c.parts) for (const [end, size] of [[points[0], Math.min(1, grown * 4)], [points.at(-1), Math.max(0, grown * 4 - 3)]]) {
      v.copy(end).sub(camera.position);
      const far = v.length(), wide = (HOUSE * (c.id === picked ? 1.45 : 1) * size * 2 * far * Math.tan((camera.fov * Math.PI) / 360)) / (box.clientHeight * camera.zoom);
      v.setLength(far - 110).add(camera.position); // over the trees and its own line
      spot.makeScale(wide, wide, wide).setPosition(v.x, v.y - wide * 0.45, v.z);
      houses.forEach((mesh, k) => { mesh.setMatrixAt(n, spot); mesh.setColorAt(n, k ? roof.copy(c.color).multiplyScalar(0.3) : c.color); });
      n++;
    }
    for (const mesh of houses) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }
  function drawRopes() {
    for (const c of cables) for (const part of c.parts) part.skin.color.copy(c.color); // the live status also shows in the weather view
    const grown = Math.max(0, (amount - 0.3) / 0.7);
    ropes.visible = grown > 0;
    for (const mesh of houses) mesh.visible = grown > 0;
    if (!grown) return;
    drawHouses(grown);
    const at = [], color = [], w = box.clientWidth, h = box.clientHeight, v = new T.Vector3();
    for (const c of [...cables].sort((a, b) => (a.id === picked) - (b.id === picked))) {
      for (const part of c.parts) {
        const line = part.points.map((q) => {
          v.copy(q).sub(camera.position);
          v.setLength(Math.max(500, v.length() - 90)).add(camera.position).project(camera); // a little nearer, over the trees beside it
          return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h, v.z];
        });
        part.seen = line;
        const last = (line.length - 1) * grown, r = c.id === picked ? 3 : 1.8;
        for (const [wide, tint, nearer] of [[r + 1.1, paint.rim, 0], [r, c.color, 2e-5]]) {
          for (let i = 0; i < last; i++) {
            if (c.dashed && i % 2) continue;
            const a = line[i], b = line[i + 1], f = Math.min(1, last - i), e = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f);
            const n = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nx = (-(e[1] - a[1]) / n) * wide, ny = ((e[0] - a[0]) / n) * wide, ex = (ny / wide) * 0.7, ey = (-nx / wide) * 0.7; // a hair longer, so that no gap shows at a bend
            for (const [px, py, pz] of [[a[0] + nx - ex, a[1] + ny - ey, a[2]], [a[0] - nx - ex, a[1] - ny - ey, a[2]], [e[0] + nx + ex, e[1] + ny + ey, e[2]], [a[0] - nx - ex, a[1] - ny - ey, a[2]], [e[0] - nx + ex, e[1] - ny + ey, e[2]], [e[0] + nx + ex, e[1] + ny + ey, e[2]]]) {
              v.set((px / w) * 2 - 1, 1 - (py / h) * 2, pz - nearer).unproject(camera);
              at.push(v.x, v.y, v.z); color.push(tint.r, tint.g, tint.b);
            }
          }
        }
      }
    }
    ropes.geometry.dispose();
    ropes.geometry = new T.BufferGeometry();
    ropes.geometry.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    ropes.geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  }
  /** Puts each lift's name beside it where there is room. A name keeps its place while it can, so that it doesn't jump as the model turns. */
  function placeNames() {
    const w = box.clientWidth, h = box.clientHeight, rect = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    const taken = [".views", ".credits", ".liftcard", ".liftsync", ".reset"].map((s) => box.querySelector(s)).filter((el) => el?.offsetParent).map(rect);
    const title = box.parentElement.querySelector(".title");
    if (title) taken.push(rect(title));
    const ropesAt = cables.flatMap((c) => c.parts.flatMap((part) => part.seen ?? []));
    const spots = [0.5, 0.3, 0.7, 0.15, 0.88, ...(look.zoom > 1 ? [0.4, 0.6, 0.22, 0.78, 0.05, 0.95] : [])].flatMap((f) => [[f, 1], [f, -1]]);
    for (const c of [...cables].sort((a, b) => (b.id === picked) - (a.id === picked) || b.long - a.long)) {
      const el = c.tag, line = c.parts[0]?.seen;
      if (!el || !line) continue;
      const tw = el.offsetWidth, th = el.offsetHeight;
      let best = null;
      for (const spot of c.spot ? [c.spot, ...spots] : spots) {
        const [x, y] = line[Math.round(spot[0] * (line.length - 1))], r = { x: spot[1] > 0 ? x + 9 : x - tw - 9, y: y - th / 2, w: tw, h: th };
        if (r.x < 0 || r.x + tw > w || r.y < 0 || r.y + th > h || taken.some((t) => hit(r, t))) continue;
        const over = ropesAt.filter(([a, b]) => a > r.x - 3 && a < r.x + tw + 3 && b > r.y && b < r.y + th).length;
        if (!best || over < best.over) best = { r, over, spot };
        if (!over) break;
      }
      if (best && best.over > 3 && c.id !== picked) best = null; // it would hide other lifts
      el.classList.toggle("noroom", !best);
      c.spot = best?.spot;
      if (!best) continue;
      el.style.transform = `translate(${best.r.x.toFixed(1)}px, ${best.r.y.toFixed(1)}px)`;
      taken.push(best.r);
    }
  }
  /** Shows how far the lift view is open. */
  function setAmount(to) {
    amount = to;
    const left = Math.max(0, 1 - amount * 2.5); // of the weather
    lifting.uLifts.value = amount;
    strips.material.opacity = left;
    strips.visible = left > 0;
    arrow.group.visible = blowing && shown.wind && left > 0;
    arrow.group.position.copy(now.arrow.position);
    arrow.group.scale.setScalar(now.arrow.size * now.scale * Math.max(0.01, left));
    drawSun();
  }
  function drawSun() {
    const left = Math.max(0, 1 - amount * 2.5), { ball, halo, path } = disc;
    path.visible = Boolean(sky && shown.sun && left > 0);
    ball.visible = halo.visible = path.visible && sky.sun.height > 0;
    ball.scale.setScalar(Math.max(0.01, left * now.scale)); halo.scale.copy(ball.scale);
  }
  function drawSky() {
    drawSun();
    if (sky) {
      const { ball, halo, path } = disc, way = sky.path, gap = Math.max(3, way.length / DOTS); // half an hour, or more on a long way
      ball.position.copy(onDome(sky.sun)); halo.position.copy(ball.position);
      path.count = Math.min(DOTS, Math.ceil(way.length / gap));
      for (let i = 0; i < path.count; i++) { const v = onDome(way[Math.floor(i * gap)]); path.setMatrixAt(i, turned.makeScale(now.scale, now.scale, now.scale).setPosition(v)); }
      path.instanceMatrix.needsUpdate = true;
    }
    draw();
  }

  /* The mountain hangs on a spring: a drag turns it only some way from the first view, with more resistance the farther it is, and it swings back when let go. `pull` is how far it would be without the resistance. */
  const held = (pull, most) => most * Math.tanh(pull / most), pullOf = (shift, most) => most * Math.atanh(Math.min(0.9999, Math.max(-0.9999, shift / most)));
  let drag = null, swing = 0;
  /** The place on the ground at a spot of the screen, given as in `look`. */
  const groundAt = ([x, y]) => { ray.setFromCamera(new T.Vector3(x * 2, -y * 2, 0), camera); return ray.intersectObject(terrain, true)[0]?.point ?? null; };
  const startDrag = ({ id, x, y }) => {
    swing++; // caught on its way back
    const turn = pose.turn - HOME.turn, tilt = pose.tilt - HOME.tilt;
    drag = { id, x, y, ...(lifted ? { turn, tilt } : { turn: pullOf(turn, REACH.turn), tilt: pullOf(tilt, REACH.tilt) }) };
    aim = [0, 0];
    anchor = lifted && look.zoom > 1 ? groundAt(aim) : null;
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button || moving) return;
    canvas.setPointerCapture(e.pointerId);
    startDrag({ id: e.pointerId, x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerId !== drag?.id || moving) return;
    const speed = TURN / box.clientHeight;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    const by = { turn: -dx * speed, tilt: -dy * speed };
    for (const k of ["turn", "tilt"]) pose[k] = HOME[k] + (lifted ? Math.min(FREE[k], Math.max(-FREE[k], drag[k] + by[k] / look.zoom)) : held(drag[k] + by[k], REACH[k]));
    showTurned();
  });
  const showTurned = () => { const room = size(); if (room) { stand(...room); draw(); } };
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, (e) => { if (e.pointerId === drag?.id) { drag = anchor = null; if (!lifted) swingBack(); } });
  /* The lift view can be made larger: with the wheel, or with two fingers, which also move it and turn it around its upright axis. The place under the mouse or between the fingers stays there. */
  const look = { zoom: 1, x: 0, y: 0 }; // x and y: which place of the whole view is in the middle, in parts of the box from its middle
  let anchor = null, aim = [0, 0]; // a place on the mountain that stays at a spot of the screen: in the middle while a larger view is turned, or between the fingers
  const keepIn = () => { const most = (1 - 1 / look.zoom) / 2; for (const k of ["x", "y"]) look[k] = Math.min(most, Math.max(-most, look[k])); };
  const spotOf = ([x, y]) => { const b = canvas.getBoundingClientRect(); return [(x - b.left) / b.width - 0.5, (y - b.top) / b.height - 0.5]; };
  /** Zooms, so that the place at a spot of the screen stays there. */
  function zoomTo(zoom, spot) {
    const [x, y] = spotOf(spot), was = look.zoom, now = Math.min(CLOSEST, Math.max(1, zoom));
    Object.assign(look, { zoom: now, x: look.x + x / was - x / now, y: look.y + y / was - y / now });
    keepIn();
    showTurned();
  }
  let zoomed = -Infinity;
  box.addEventListener("wheel", (e) => {
    if (!lifted || moving || e.target.closest(".liftcard")) return;
    const zoom = look.zoom * Math.exp((-e.deltaY * (e.deltaMode === 1 ? 33 : 1)) * (e.ctrlKey ? 0.01 : 0.0016)); // two fingers on a trackpad come as small turns with ctrl
    if (!e.ctrlKey && look.zoom === 1 && e.deltaY >= 0 && e.timeStamp - zoomed > 250) return; // it is whole already, so the page scrolls on
    e.preventDefault();
    if (look.zoom > 1 || e.deltaY < 0) zoomed = e.timeStamp;
    if (e.deltaY) zoomTo(zoom, [e.clientX, e.clientY]);
  }, { passive: false });
  /* A larger lift view moves with the mouse while its wheel is held down. */
  let pan = null;
  const pans = (e) => lifted && e.button === 1 && !e.target.closest(".liftcard, .credits");
  box.addEventListener("mousedown", (e) => { if (pans(e)) e.preventDefault(); }); // or the browser starts to scroll by itself
  box.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || moving || !pans(e)) return;
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY };
    box.setPointerCapture(e.pointerId);
    box.classList.add("panning");
  });
  box.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pan?.id || moving) return;
    look.x -= (e.clientX - pan.x) / box.clientWidth / look.zoom; look.y -= (e.clientY - pan.y) / box.clientHeight / look.zoom;
    pan.x = e.clientX; pan.y = e.clientY;
    keepIn();
    showTurned();
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) box.addEventListener(type, (e) => { if (e.pointerId === pan?.id) { pan = null; box.classList.remove("panning"); } });
  const fingers = new Map();
  let pinch = null;
  const span = () => { const [a, b] = [...fingers.values()]; return { long: Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  const around = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle)); // the short way
  box.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || e.target.closest(".liftcard, .views, .credits, .reset")) return;
    if (e.isPrimary) fingers.clear();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (!lifted || moving || fingers.size !== 2) return;
    drag = pressed = press = null;
    pinch = { ...span(), twist: 0 };
    aim = spotOf(pinch.at);
    anchor = groundAt(aim) ?? ray.ray.at(middle.distanceTo(camera.position), new T.Vector3()); // beside the mountain, a place in the air
  });
  box.addEventListener("pointermove", (e) => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (!pinch || !lifted || moving) return;
    const next = span();
    // Two fingers never move quite straight, so the mountain only turns once they have clearly twisted. It starts from there, without a jump.
    const step = around(next.angle - pinch.angle), twist = pinch.twist + step, turns = pinch.turns || Math.abs(twist) > LOOSE;
    if (turns) pose.turn = HOME.turn + Math.min(FREE.turn, Math.max(-FREE.turn, pose.turn - HOME.turn + (pinch.turns ? step : twist - Math.sign(twist) * LOOSE)));
    look.zoom = Math.min(CLOSEST, Math.max(1, (look.zoom * next.long) / pinch.long));
    aim = spotOf(next.at);
    pinch = { ...next, twist, turns };
    showTurned();
  });
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => {
    if (!fingers.delete(e.pointerId) || !pinch) return;
    pinch = anchor = null;
    const [rest] = fingers;
    if (rest && lifted && !moving) { try { canvas.setPointerCapture(rest[0]); startDrag({ id: rest[0], x: rest[1][0], y: rest[1][1] }); } catch { /* that finger is gone too */ } } // it goes on turning
  });
  /** Lets the mountain swing back to the first view, a little past it and to rest. */
  function swingBack() {
    const me = ++swing, STIFF = 90, BRAKE = 13, speed = { turn: 0, tilt: 0 }; // per second
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { Object.assign(pose, HOME); return showTurned(); }
    let last = performance.now();
    const step = (now) => {
      if (me !== swing || moving) return;
      let left = Math.min(0.064, Math.max(0, (now - last) / 1000)), still = true;
      last = now;
      for (; left > 0; left -= 0.004) for (const k of ["turn", "tilt"]) {
        const dt = Math.min(left, 0.004);
        speed[k] += (-STIFF * (pose[k] - HOME[k]) - BRAKE * speed[k]) * dt;
        pose[k] += speed[k] * dt;
      }
      for (const k of ["turn", "tilt"]) if (Math.abs(pose[k] - HOME[k]) > 5e-4 || Math.abs(speed[k]) > 5e-3) still = false;
      if (still) Object.assign(pose, HOME);
      showTurned();
      if (!still) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  /* A finger on the 3D view only turns the mountain and never scrolls the page (style.css sets the rest of the box). When it starts on a label, the drag is handed on to the canvas once it moves, so a tap still presses the label. */
  let press = null;
  box.addEventListener("pointerdown", (e) => { press = e.pointerType === "touch" && e.isPrimary && e.target !== canvas && !e.target.closest(".views, .liftcard, .credits") ? e : null; });
  box.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.pointerId || Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) < 8) return;
    press = null;
    const { pointerId, pointerType, isPrimary, clientX, clientY } = e;
    canvas.dispatchEvent(new PointerEvent("pointerdown", { pointerId, pointerType, isPrimary, clientX, clientY, button: 0, buttons: 1 }));
  });
  const middle = now.middle.clone(); // what the camera turns around now

  /** How far away the camera must be, and how far the picture must move, to fit the mountain as the first view shows it into the part of the box that is free: beside the labels, or nearly all of it in the lift view. */
  function fit(w, h) {
    const narrow = w < 600, left = lifted ? 0 : box.querySelector(".bands").offsetWidth + (narrow ? -12 : 40), right = lifted ? (narrow ? 4 : 0) : narrow ? 44 : 95; // on a phone only the chosen box is that wide, so the mountain can come closer
    const [top, bottom] = lifted ? (narrow ? [2, 14] : [14, 24]) : narrow ? [8, 18] : [50, 50]; // the same above and below, so the middle is level with the middle of the labels
    const room = { w: w - left - right, h: h - top - bottom };
    const away = FRONT, was = camera.position.clone(), p = new T.Vector3(), wasZoom = camera.zoom;
    const { middle, outline, ground } = now, halo = HALO * now.scale;
    const points = lifted ? ground : shown.sun && sky ? [...outline, ...sky.path.flatMap((at) => [-halo, halo].map((z) => { const v = onDome(at); v.z += z; return v; }))] : outline;
    camera.zoom = 1;
    camera.setViewOffset(w, h, 0, 0, w, h);
    let x0, x1, y0, y1;
    const fits = (far) => { // whether the mountain is small enough from this far away
      camera.position.copy(middle).addScaledVector(away, far);
      camera.lookAt(middle);
      camera.updateMatrixWorld();
      x0 = y0 = Infinity; x1 = y1 = -Infinity;
      for (const v of points) {
        p.copy(v).project(camera);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      return ((x1 - x0) * w) / 2 <= room.w && ((y1 - y0) * h) / 2 <= room.h;
    };
    // The nearest place that fits, never inside the mountain.
    let close = all.outline.reduce((most, v) => Math.max(most, p.copy(v).sub(middle).dot(away)), -Infinity) + 200, far = all.long * 10;
    for (let i = 0; i < 16; i++) { const half = (close + far) / 2; if (fits(half)) far = half; else close = half; }
    if (now === part) return closeUp(w, h, { left, top, room, points, far, fits, done() { camera.position.copy(was); camera.zoom = wasZoom; } });
    fits(far);
    camera.position.copy(was);
    camera.zoom = wasZoom;
    // Put the middle of what shows into the middle of the room.
    const cx = (((x0 + x1) / 2 + 1) / 2) * w, cy = ((1 - (y0 + y1) / 2) / 2) * h;
    const { x: mx, y: my, z: mz } = middle;
    if (lifted) return { mx, my, mz, far, near: OPENS_AT, ox: w / 2 + (cx - w / 2) * OPENS_AT - (left + room.w / 2), oy: h / 2 + (cy - h / 2) * OPENS_AT - (top + room.h / 2) };
    const set = narrow && shown.sun && sky ? { zoom: 1, x: first.phone.x, y: 0 } : narrow ? first.phone : first.wide; // on a phone the way of the sun needs all the room
    return { mx, my, mz, far, near: set.zoom, ox: cx - (left + room.w / 2) - set.x * w, oy: cy - (top + room.h / 2) - set.y * h };
  }
  /**
   * The same for one resort's part of a shared mountain: it fills the room, with a bit more margin where linked areas go on. The camera stands as far away as the whole mountain needs, and brings the part closer like a telephoto lens, so it is never inside a neighbor.
   */
  function closeUp(w, h, { left, top, room, points, far, fits, done }) {
    fits(far);
    const edges = (list) => {
      const p = new T.Vector3(), e = [Infinity, Infinity, -Infinity, -Infinity]; // left, top, right and bottom
      for (const v of list) {
        p.copy(v).project(camera);
        const x = ((p.x + 1) / 2) * w, y = ((1 - p.y) / 2) * h;
        e[0] = Math.min(e[0], x); e[1] = Math.min(e[1], y); e[2] = Math.max(e[2], x); e[3] = Math.max(e[3], y);
      }
      return e;
    };
    const e = edges(points), whole = edges(all.ground), long = Math.max(e[2] - e[0], e[3] - e[1]);
    const [x0, y0, x1, y1] = e.map((at, i) => { const out = i < 2 ? -1 : 1, on = Math.max(0, (whole[i] - at) * out); return at + out * (SIDE * long + Math.min(on, LINKED * long)); });
    done();
    const near = Math.min(room.w / (x1 - x0), room.h / (y1 - y0)) * (lifted ? OPENS_AT : 1), at = [left + room.w / 2, top + room.h / 2], size = [(x1 - x0) * near, (y1 - y0) * near];
    frameOf = [at[0] - size[0] / 2, at[1] - size[1] / 2, ...size];
    const { x: mx, y: my, z: mz } = now.middle;
    return { mx, my, mz, far, near, ox: w / 2 + ((x0 + x1) / 2 - w / 2) * near - at[0], oy: h / 2 + ((y0 + y1) / 2 - h / 2) * near - at[1] };
  }
  let frameOf = null; // where that part is in the box, with its margins: left, top, width and height
  const HOME = { turn: 0, tilt: 0 }; // the first view in the camera's own angles, filled by `arrange`
  const first = { wide: { zoom: 1, x: 0, y: 0 }, phone: { zoom: 1, x: 0, y: 0 } }; // what the first view adds to the fit: how much closer, and how far to the right and down, in parts of the box
  let faced = false; // `turnToShown` has chosen the first view
  let pose = { ...HOME, mx: 0, my: 0, mz: 0, far: 1, near: 1, ox: 0, oy: 0 };
  function stand(w, h) {
    const { turn, tilt, mx, my, mz, far, near, ox, oy } = pose;
    middle.set(mx, my, mz);
    camera.zoom = near;
    camera.setViewOffset(w, h, ox, oy, w, h);
    camera.position.set(Math.sin(tilt) * Math.sin(turn), Math.cos(tilt), Math.sin(tilt) * Math.cos(turn)).multiplyScalar(far).add(middle);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    const whole = { zoom: near, ox, oy };
    if (pose.turn !== HOME.turn || pose.tilt !== HOME.tilt) keepWhole(w, h, whole);
    if (look.zoom === 1) return;
    if (anchor) {
      const at = anchor.clone().project(camera);
      look.x = at.x / 2 - aim[0] / look.zoom; look.y = -at.y / 2 - aim[1] / look.zoom;
      keepIn();
    }
    camera.zoom = whole.zoom * look.zoom;
    camera.setViewOffset(w, h, (whole.ox + look.x * w) * look.zoom, (whole.oy + look.y * h) * look.zoom, w, h);
  }
  function keepWhole(w, h, whole) {
    const { near, ox, oy } = pose;
    // A turned mountain can be taller than a low box, or wider than the lift view: then it gets a bit smaller and moves, so that nothing is cut off.
    const EDGE = 3, v = new T.Vector3();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const spot of now.ground) {
      v.copy(spot).project(camera);
      const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const across = lifted && (x0 < EDGE || x1 > w - EDGE); // beside the boxes of the weather there is no room to give
    if (y0 >= EDGE && y1 <= h - EDGE && !across) return;
    const k = Math.min(1, (h - 2 * EDGE) / (y1 - y0), across ? (w - 2 * EDGE) / (x1 - x0) : 1), after = (y) => (y + oy - h / 2) * k + h / 2 - oy, afterX = (x) => (x + ox - w / 2) * k + w / 2 - ox;
    whole.zoom = camera.zoom = near * k;
    whole.oy = oy + Math.min(0, after(y0) - EDGE) + Math.max(0, after(y1) - h + EDGE);
    if (across) whole.ox = ox + Math.min(0, afterX(x0) - EDGE) + Math.max(0, afterX(x1) - w + EDGE);
    camera.setViewOffset(w, h, whole.ox, whole.oy, w, h);
  }
  /** Gives the canvas the size of its box. Answers false while the box has none. */
  function size() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return false;
    renderer.setSize(w, h, false);
    others.uEdge.value = [0, 0, canvas.width, canvas.height];
    camera.aspect = w / h;
    return [w, h];
  }
  /** Fits the mountain into its room. A turned mountain keeps its angle and size. */
  function frame() {
    if (moving) return; // the next step of the movement does it
    const room = size();
    if (!room) return;
    pose = { ...pose, ...fit(...room) };
    stand(...room);
    draw();
  }
  function placeArrow(to, { east, south, altitude, size }) {
    const { position: p } = to;
    p.set(east ?? p.x, altitude == null ? p.y : altitude * up, south ?? p.z);
    to.size = size ?? to.size;
  }
  /** Sets where the first view looks from, in degrees, and what depends on it. */
  function face(turn, tilt) {
    if (turn == null && tilt == null) return;
    if (turn != null) HOME.turn = Math.PI - (turn * Math.PI) / 180;
    if (tilt != null) HOME.tilt = Math.PI / 2 - (tilt * Math.PI) / 180;
    FRONT.setFromSphericalCoords(1, HOME.tilt, HOME.turn);
    setLines();
  }
  /** A shared mountain has a first view for the resort alone and one for all of it. Turns to the one that belongs to what is in color. */
  function turnToShown() {
    const next = part && !shown.others ? part : all, opening = !faced;
    faced = true;
    if (next === now) return;
    now = next;
    const { turn, tilt } = now === all ? resort.view3d.whole : resort.view3d;
    face(turn, tilt);
    drawSky();
    if (opening) { Object.assign(pose, HOME); setAmount(amount); frame(); return; }
    setAmount(amount);
    const round = 2 * Math.PI;
    pose.turn += Math.round((HOME.turn - pose.turn) / round) * round; // the short way
    travel(OPENING);
  }
  /**
   * Changes the first view and the wind arrow, and answers with all that is set, in the same shape. tune.html is made of this.
   * turn and tilt are degrees: the compass direction that one looks from, and how high above the horizon. The arrow's place is meters east and south of the model's origin, and its altitude.
   * colors are { trees, forest, runs } for both themes, or { dark: { … }, light: { … } }. The light in the scene shades them.
   */
  function arrange({ turn, tilt, wide, phone, wind: to, colors } = {}) {
    if (colors) {
      const { dark, light, ...both } = colors;
      Object.assign(tints.dark, both, dark); Object.assign(tints.light, both, light);
      tint();
    }
    const rad = Math.PI / 180;
    face(turn, tilt);
    Object.assign(first.wide, wide); Object.assign(first.phone, phone);
    if (to) {
      placeArrow(now.arrow, to);
    }
    setAmount(amount);
    Object.assign(pose, HOME);
    frame();
    const place3d = ({ position: { x, y, z }, size: s }) => ({ east: Math.round(x), south: Math.round(z), altitude: Math.round(y / up), size: s });
    return { turn: (180 - HOME.turn / rad + 360) % 360, tilt: 90 - HOME.tilt / rad, wide: { ...first.wide }, phone: { ...first.phone }, wind: place3d(now.arrow), colors: { dark: { ...tints.dark }, light: { ...tints.light } } };
  }
  /** Opens or closes the lift view. It can turn back halfway. */
  function openLifts(open) {
    if (open === lifted) return;
    lifted = open;
    travel(OPENING * Math.max(0.3, Math.abs((open ? 1 : 0) - amount)));
  }
  /** Puts the lift view back as it opened, after turning and zooming. */
  function resetLifts() { if (lifted && !moving) travel(450); }
  /** Moves to the first look of the view that is open now. */
  function travel(long) {
    const open = lifted, to = HOME, start = { ...pose }, seenAt = { ...look }, from = amount, began = performance.now(), me = ++moving;
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : long;
    drag = anchor = pinch = null;
    const step = () => {
      if (me !== moving) return; // turned back
      const part = time ? Math.min(1, (performance.now() - began) / time) : 1, f = part * part * (3 - 2 * part), room = size();
      setAmount(from + ((open ? 1 : 0) - from) * f);
      if (room) {
        const end = { ...to, ...fit(...room) };
        for (const key of Object.keys(pose)) pose[key] = start[key] + (end[key] - start[key]) * f;
        for (const [key, end] of [["zoom", 1], ["x", 0], ["y", 0]]) look[key] = seenAt[key] + (end - seenAt[key]) * f;
        stand(...room);
        render();
      }
      if (part < 1) { requestAnimationFrame(step); return; }
      moving = 0;
      Object.assign(pose, { turn: to.turn, tilt: to.tilt });
      Object.assign(look, { zoom: 1, x: 0, y: 0 });
      frame();
    };
    step();
  }

  /* Drawing, only while the mountain is on the screen. */
  const labels = resort.bands.map((_, n) => box.querySelector(`.bands [data-band="${n}"]`));
  const tags = Object.fromEntries(["snow", "zero"].map((key) => [key, { el: box.querySelector(`.tag-${key}`), points: [], m: null, ...flatMark() }]));
  const showLines = () => { for (const tag of Object.values(tags)) if (tag.uniform) tag.uniform.value = tag.m == null || !shown.lines ? -1e6 : tag.m * up; box.classList.toggle("nolines", !shown.lines); };
  let heights = [null, null]; // of the snow line and the freezing level, in meters
  /** Puts the two lines on the ground that the view is made for. */
  function setLines() {
    for (const [tag, at, uniform] of [[tags.snow, heights[0], lines.uSnow], [tags.zero, heights[1], lines.uZero]]) {
      const m = at * up > now.top ? null : at; // no line above the top of the mountain
      if (at != null) tag.el.hidden = m == null;
      tag.m = m;
      tag.uniform = uniform;
      tag.points = m == null ? [] : contour(m * up);
    }
    showLines();
  }
  /* The labels of the two lines are painted into the 3D picture, right after the ground and before all else, so that everything but the ground covers them. The buttons over them are see-through. */
  scene.traverse((o) => { if (o.isMesh && !drawn.has(o.material)) o.renderOrder = Math.max(o.renderOrder, 2); });
  function flatMark() {
    const flat = (map) => {
      const skin = new T.MeshBasicMaterial({ map, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false });
      Object.assign(skin, { blending: 5, blendSrcAlpha: 201, blendDstAlpha: 205 }); // see-through, but sorted with the solid things
      skin.customProgramCacheKey = () => (map ? "label" : "dots");
      skin.onBeforeCompile = (s) => { // its corners are places on the screen already
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 along; varying vec2 vAlong;").replace("#include <project_vertex>", "vec4 mvPosition = vec4(0.0); gl_Position = vec4(position.xy, 0.0, 1.0); vAlong = along;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vAlong;")
          .replace("#include <opaque_fragment>", `#include <opaque_fragment>${map ? "" : "\ngl_FragColor.a *= 1.0 - smoothstep(0.7, 1.3, length(vec2(mod(vAlong.x, 5.0) - 2.5, vAlong.y)));"}`);
      };
      const mesh = new T.Mesh(new T.BufferGeometry(), skin);
      mesh.geometry.setAttribute("position", new T.Float32BufferAttribute(new Array(12).fill(0), 3));
      mesh.geometry.setAttribute("along", new T.Float32BufferAttribute(new Array(8).fill(0), 2));
      mesh.geometry.setAttribute("uv", new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); // a painted picture starts at its top
      mesh.geometry.setIndex([0, 1, 2, 0, 2, 3]);
      Object.assign(mesh, { frustumCulled: false, renderOrder: 1, visible: false });
      scene.add(mesh);
      return mesh;
    };
    return { plate: flat(new T.DataTexture(new Uint8Array(4), 1, 1)), dots: flat(null), painted: "" };
  }
  /** Puts a flat mesh on the screen: its four corners in pixels, and for the dots how far along and beside their way each is. */
  function lay({ geometry }, corners, along) {
    const w = box.clientWidth, h = box.clientHeight, { position, along: way } = geometry.attributes;
    corners.forEach(([x, y], i) => { position.setXYZ(i, (x / w) * 2 - 1, 1 - (y / h) * 2, 0); if (along) way.setXY(i, ...along[i]); });
    position.needsUpdate = way.needsUpdate = true;
  }
  /** Paints the words of a label as its button would show them. */
  function paintTag(tag, w, h) {
    const css = getComputedStyle(tag.el), [fill, ink] = ["--fill", "--text"].map((v) => css.getPropertyValue(v).trim()), sharp = renderer.getPixelRatio();
    const now = [tag.el.textContent, fill, ink, w, h, sharp, css.fontSize, document.fonts.status].join();
    if (now === tag.painted) return;
    tag.painted = now;
    const W = Math.ceil(w * sharp), H = Math.ceil(h * sharp), c = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d", { willReadFrequently: true });
    c.scale(sharp, sharp);
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(0, 0, w, h, parseFloat(css.borderTopLeftRadius));
    c.fill();
    c.fillStyle = ink;
    c.textBaseline = "middle";
    let x = parseFloat(css.paddingLeft);
    for (const part of tag.el.childNodes) {
      if (part.offsetWidth === 0) continue; // a word that small screens leave out
      c.font = `${part.nodeName === "B" ? 800 : 600} ${css.fontSize} ${css.fontFamily}`;
      c.fillText(part.textContent, x, h / 2 + 0.5);
      x += c.measureText(part.textContent).width;
    }
    const { data } = c.getImageData(0, 0, W, H), texture = new T.DataTexture(new Uint8Array(data.buffer), W, H);
    Object.assign(texture, { colorSpace: "srgb", minFilter: T.LinearFilter, magFilter: T.LinearFilter, needsUpdate: true });
    tag.plate.material.map.dispose();
    tag.plate.material.map = texture;
    tag.dots.material.color.set(fill);
  }
  const eye = new T.Raycaster(), solid = ["terrain", "base"].map((name) => model.getObjectByName(name)).filter(Boolean);
  /** The point of a line that is farthest right on the screen and not behind the mountain. */
  function rightEnd(points) {
    const seen = points.map((p) => ({ p, at: screen(p) })).sort((a, b) => b.at[0] - a.at[0]);
    let tries = 0, last = Infinity;
    for (const { p, at } of seen) {
      if (last - at[0] < 5) continue; // too close to one that is hidden
      const away = p.distanceTo(camera.position);
      eye.set(camera.position, p.clone().sub(camera.position).normalize());
      if (!(eye.intersectObjects(solid, true)[0]?.distance < away - 25)) return at;
      last = at[0];
      if (++tries > 40) break;
    }
    return null;
  }
  const p = new T.Vector3();
  const screen = (v) => { p.copy(v).project(camera); return [((p.x + 1) / 2) * box.clientWidth, ((1 - p.y) / 2) * box.clientHeight]; };
  let queued = false, seen = true;
  const draw = () => { if (!queued && seen) { queued = true; requestAnimationFrame(render); } };

  function render() {
    queued = false;
    const az = pose.turn - 0.8; // the light follows the view, so no side goes black
    sun.position.set(Math.sin(az) * 3000, 2400, Math.cos(az) * 3000);
    camera.updateMatrixWorld(); // turning has moved it, and the places on the screen are worked out before the picture
    if (strips.visible) drawLines();
    drawRopes();
    if (amount < 1) place2d(); else {
      turnCompass();
      for (const { plate, dots } of Object.values(tags)) plate.visible = dots.visible = false; // without motion, place2d never sees them fade
    }
    renderer.render(scene, camera);
    if (ropes.visible) placeNames();
  }

  /** Puts the labels and tags where the model is now. */
  function place2d() {
    const H = box.clientHeight, buttons = box.querySelector(".views").offsetHeight;
    const over = box.querySelector(".body"); // tells about the sun under the mouse
    over.hidden = !disc.ball.visible;
    if (disc.ball.visible) { const [x, y] = screen(disc.ball.position); over.style.transform = `translate(${(x - 18).toFixed(1)}px, ${(y - 18).toFixed(1)}px)`; }
    const right = box.clientWidth;
    if (shown.wind && shown.labels && arrow.group.visible) { // the label is always just above the arrow, over the lines and dots
      const el = box.querySelector(".tag-wind"), w = el.offsetWidth, h = el.offsetHeight;
      const edge = [[0, 0, -290], [0, 112, -30], [0, 38, 300]].map((v) => screen(arrow.group.localToWorld(new T.Vector3(...v))));
      const y = Math.max(0, Math.min(...edge.map((e) => e[1])) - h - 10), room = right - (y < buttons + 8 ? 50 : 0) - w;
      const x = Math.min(room, screen(arrow.group.position)[0] - w / 2);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }

    /* The labels of the lines: at the right edge, as high as the right end of their line, with dots leading to it. */
    const put = [], left = Math.max(0, 1 - amount * 2.5);
    for (const tag of [tags.zero, tags.snow]) {
      const on = tag.m != null && shown.lines && left > 0;
      tag.plate.visible = on; tag.dots.visible = false;
      if (!on) continue;
      const w = tag.el.offsetWidth, h = tag.el.offsetHeight, end = rightEnd(tag.points);
      if (!w) { tag.plate.visible = false; continue; } // nothing is shown yet
      if (end) tag.last = end[1] - h / 2;
      put.push({ tag, w, h, end, y: tag.last ?? H / 2 });
    }
    const lowest = H - 28; // the credits are below
    if (put.length === 2 && put[1].y - put[0].y < put[0].h + 4) { // the freezing level is the higher one
      const mid = (put[0].y + put[1].y) / 2, half = (put[0].h + 4) / 2;
      put[0].y = mid - half; put[1].y = mid + half;
    }
    for (const [i, t] of put.entries()) t.y = Math.max(i * (t.h + 4), Math.min(lowest - t.h - (put.length - 1 - i) * (t.h + 4), t.y));
    for (const { tag, w, h, end, y } of put) {
      const x = right - w - (y < buttons + 8 ? box.querySelector(".views").offsetWidth + 6 : 0); // beside the buttons, which are up there
      tag.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      paintTag(tag, w, h);
      tag.plate.material.opacity = tag.dots.material.opacity = left;
      lay(tag.plate, [[x, y + h], [x + w, y + h], [x + w, y], [x, y]]);
      if (!end || end[0] > x - 6) continue;
      const from = [x - 1, y + h / 2], dx = end[0] - from[0], dy = end[1] - from[1], long = Math.hypot(dx, dy), [nx, ny] = [(-dy / long) * 2, (dx / long) * 2];
      tag.dots.visible = true;
      lay(tag.dots, [[from[0] + nx, from[1] + ny], [end[0] + nx, end[1] + ny], [end[0] - nx, end[1] - ny], [from[0] - nx, from[1] - ny]], [[0, 2], [long, 2], [long, -2], [0, -2]]);
    }
    turnCompass();
  }
  const turnCompass = () => box.querySelector(".compass").style.setProperty("--turn", `${((pose.turn * 180) / Math.PI).toFixed(1)}deg`);

  // A click beside a lift chooses it. A click that ends a turn does not.
  let pressed = null;
  const nearest = (e) => {
    const { left, top } = canvas.getBoundingClientRect(), x = e.clientX - left, y = e.clientY - top;
    let best = null, least = e.pointerType === "mouse" ? 12 : 24;
    if (amount === 1) for (const c of cables) for (const part of c.parts) for (const [a, b] of part.seen ?? []) { const d = Math.hypot(a - x, b - y); if (d < least) { least = d; best = c.id; } }
    return best;
  };
  canvas.addEventListener("pointerdown", (e) => { pressed = [e.clientX, e.clientY]; });
  canvas.addEventListener("pointerup", (e) => {
    if (amount === 1 && pressed && Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) < 6) box.dispatchEvent(new CustomEvent("lift", { detail: nearest(e) }));
    pressed = null;
  });
  canvas.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !e.buttons) canvas.style.cursor = nearest(e) != null ? "pointer" : ""; });
  new ResizeObserver(() => { frame(); render(); }).observe(box); // drawn at once, because a new size empties the canvas
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) draw(); }).observe(box);
  document.addEventListener("visibilitychange", draw);

  canvas.addEventListener("webglcontextrestored", draw); // a phone can take the graphics away for a while
  busy(t("drawing the mountain"));
  box.prepend(canvas);
  box.classList.add("solid");
  if (part && resort.view3d.whole.wind) placeArrow(all.arrow, resort.view3d.whole.wind);
  arrange(resort.view3d);
  return {
    copyright, openLifts,
    /** For the pictures of tools/look.mjs: where the resort's part of a shared mountain is, in parts of the canvas (left, top, width, height), with the gray of the others fading out there. Null for a mountain that isn't shared. */
    cutOut() {
      if (now !== part) return null;
      const w = box.clientWidth, h = box.clientHeight, [x, y, wide, high] = [frameOf[0] / w, frameOf[1] / h, frameOf[2] / w, frameOf[3] / h];
      others.uEdge.value = [x * canvas.width, (1 - y - high) * canvas.height, (x + wide) * canvas.width, (1 - y) * canvas.height];
      return [x, y, wide, high];
    }, resetLifts, arrange,
    /** How far a drag on the screen moves something at the arrow's place: meters per pixel, and the direction of the screen's right as [east, south]. */
    scaleAt() {
      const far = arrow.group.position.distanceTo(camera.position), turn = pose.turn;
      return { meters: (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / (box.clientHeight * camera.zoom), right: [Math.cos(turn), -Math.sin(turn)], up };
    },
    /** The lifts as { id, modelNames, color, dashed, tag }, with `tag` the button that names one, and the chosen one's id. */
    setLifts(list, chosen) {
      const spots = new Map(cables.map((c) => [c.id, c.spot]));
      picked = chosen;
      cables = list.map(({ id, modelNames, color, dashed, tag, length_m }) => ({ id, dashed, tag, long: length_m, spot: spots.get(id), color: new T.Color(color), parts: modelNames.map(partOf).filter(Boolean) }));
      paintLifts(); // those that are no longer in the list lose their color
      draw();
    },
    /** Call it when the labels have changed. */
    draw() { place2d(); draw(); },
    /** The weather to show: snow line and freezing level in metres, wind as { wind, dir } in km/h or null. */
    update({ line, freezing, wind, sky: now }) {
      const first = !sky;
      sky = now;
      drawSky();
      if (first && shown.sun) frame();
      heights = [line, freezing];
      setLines();
      blowing = wind?.dir != null;
      arrow.group.visible = blowing && shown.wind && amount < 0.4;
      if (blowing) {
        arrow.group.rotation.y = (-(wind.dir + 180) * Math.PI) / 180;
        arrow.group.updateMatrixWorld();
        arrow.skin.color.set(windColor(wind.wind)).offsetHSL(0, 0.12, -0.17); // stronger than the chips, to stand out from the snow
      }
      place2d(); // the labels are new, and drawing can take a moment
      draw();
    },
    /** Draws for as long as the boxes take to change their size, so that the lines go along. */
    follow() {
      const end = performance.now() + 400;
      const next = () => { draw(); if (performance.now() < end) requestAnimationFrame(next); };
      next();
    },
    /** Shows or hides the wind arrow, its label, the sun, and the snow and 0° lines, and gives the parts of linked resorts their colors (`others`), which has a view of its own: show({ labels: false }). */
    show(change) {
      const { sun: had } = shown;
      Object.assign(shown, change);
      others.uGray.value = shown.others ? 0 : 1;
      paintLifts();
      arrow.group.visible = blowing && shown.wind && amount < 0.4;
      box.classList.toggle("nowind", !(shown.wind && shown.labels));
      showLines();
      drawSky();
      if (shown.sun !== had) frame(); // its way needs some room
      turnToShown();
      place2d();
      draw();
    },
    theme(name) {
      const c = COLORS[name];
      themed = name; tint();
      others.uFaint.value = name === "light" ? [0.3, 0.36] : [0.12, 0.03];
      paintLifts();
      const css = getComputedStyle(document.documentElement);
      paint.pin.set(css.getPropertyValue("--pin").trim()); paint.rim.set(css.getPropertyValue("--bg").trim());
      const color = css.getPropertyValue("--sun").trim();
      disc.path.material.color.set(color); disc.halo.material.color.set(color);
      hemi.color.set(c.sky); hemi.groundColor.set(c.ground);
      lines.uZeroColor.value.set(css.getPropertyValue("--zeroline").trim());
      lines.uSnowColor.value.set(css.getPropertyValue("--snowline").trim());
      draw();
    },
  };
}
