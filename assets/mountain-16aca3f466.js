// The mountain in 3D, with the weather of each altitude beside it.
// The lines to the labels are drawn in the scene, so that the mountain covers what is behind it.
// The labels are plain buttons. Without WebGL or the model they show as a list.
import * as T from "./three-60d70deb82.js";
import { windColor } from "./scales-176a09b7ea.js";
import { readGround } from "./shade-8194453130.js";
import { load, readModel } from "./pack-73bf8e10e1.js";

const COLORS = {
  dark: { sky: "#e6eefb", ground: "#4a4d55", freezing: "#6f86ff" },
  light: { sky: "#ffffff", ground: "#aab3c4", freezing: "#2f59d9" },
};
const FOREST = { terrain: "#17432a", trees: "#0c2d1b" }; // the ground between the runs, and the trees on it
const OPENING = 1000; // ms that the lift view takes to open or close
const MAP_VIEW = [0.91, 0.62, -0.42]; // where the resort's trail map is drawn from, fitted to five stations on its 2022-23 edition

const pause = () => new Promise((go) => setTimeout(go)); // lets the forecast show in between
/**
 * Starts the 3D view in `box`, which already holds the labels ([data-band]), tags (.tag-snow, .tag-zero, .tag-wind), a .compass, and a [data-body] for the sun and the moon. Returns { update, theme, look, show }.
 * `file` is the promise of the packed model. `step` hears what it is busy with. `plain` leaves out what asks most of a phone: smooth edges, sharp pixels and shadows.
 */
export async function startMountain(box, resort, file, { step: busy = () => {}, plain = false } = {}) {
  busy("loading the model");
  const data = await file;
  await pause();
  busy("reading the model");
  const { asset, parts: shapes } = readModel(data);
  await pause();
  busy("starting the graphics");
  const renderer = new T.WebGLRenderer({ antialias: !plain, alpha: true });
  await pause();
  busy("building the mountain");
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
    const mesh = new T.Mesh(shape, new T.MeshStandardMaterial({ color: FOREST[name] ? new T.Color(FOREST[name]) : new T.Color(...color), roughness: 0.95, metalness: 0, side: double ? T.DoubleSide : T.FrontSide, flatShading: true }));
    mesh.name = name;
    mesh.userData = facts ?? {};
    model.add(mesh);
  }
  scene.add(model, hemi, sun);
  model.updateMatrixWorld(true);
  const terrain = model.getObjectByName("terrain");

  /* The snow line and the freezing level are drawn on the ground itself, in the shader. */
  const lines = { uSnow: { value: -1e6 }, uZero: { value: -1e6 }, uZeroColor: { value: new T.Color() } };
  // The snow line is dark with a white rim, so that it shows on snow and rock, and all white on the dark sides.
  const drawn = new Set();
  /* Sun and shade lie over the model as a small picture, seen from straight above. It changes with the time and not with the view, so turning stays quick. */
  const CELL = 30; // metres for each dot of it
  const shade = { uShade: { value: null }, uShadeBox: { value: [0, 0, 1, 1] }, uLit: { value: new T.Color(1, 1, 1) }, uDark: { value: new T.Color(1, 1, 1) }, uLifts: { value: 0 } };
  for (const name of ["terrain", "base", "runs", "trees"]) {
    model.getObjectByName(name)?.traverse((o) => {
      if (!o.isMesh) return;
      if (drawn.has(o.material)) return;
      drawn.add(o.material);
      o.material.customProgramCacheKey = () => (name === "trees" ? "trees" : "ground"); // no lines on the trees
      o.material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, lines, shade);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot; uniform float uSnow, uZero; uniform vec3 uZeroColor; uniform sampler2D uShade; uniform vec4 uShadeBox; uniform vec3 uLit, uDark; uniform float uLifts;")
          .replace("#include <opaque_fragment>", `#include <opaque_fragment>
            gl_FragColor.rgb *= mix(mix(uDark, uLit, texture2D(uShade, (vSpot.xz - uShadeBox.xy) * uShadeBox.zw).r), vec3(1.0), uLifts); // the lift view has plain light
            vec3 bare = gl_FragColor.rgb;
            float px = max(fwidth(vSpot.y), 0.001);
            float a = abs(vSpot.y - uZero) / px, b = abs(vSpot.y - uSnow) / px;
            ${name === "trees" ? "a = b = 99.0;" : ""}
            if (fract((vSpot.x + vSpot.z) / 150.0) > 0.68) b = 99.0; // dashes, so it isn't taken for a run
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), 0.9 * (1.0 - smoothstep(3.0, 4.5, min(a, b))));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uZeroColor, 1.0 - smoothstep(1.3, 2.3, a));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuse.g < 0.03 ? vec3(1.0) : vec3(0.012, 0.014, 0.02), 1.0 - smoothstep(1.3, 2.3, b));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, bare, uLifts);`);
      };
    });
  }

  const corners = []; // the triangles of the ground
  const box3 = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: Infinity, y1: -Infinity };
  terrain.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, v = new T.Vector3(), list = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      list.push(v.clone());
      box3.x0 = Math.min(box3.x0, v.x); box3.x1 = Math.max(box3.x1, v.x);
      box3.z0 = Math.min(box3.z0, v.z); box3.z1 = Math.max(box3.z1, v.z);
      box3.y0 = Math.min(box3.y0, v.y); box3.y1 = Math.max(box3.y1, v.y);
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
    for (const [a, b] of corners) {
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

  /* Wind: two round arrows close over the middle of the mountain, the open air above the ground, pointing where the wind goes. */
  const W = box3.x1 - box3.x0, D = box3.z1 - box3.z0;
  ray.set(new T.Vector3((box3.x0 + box3.x1) / 2, 1e5, (box3.z0 + box3.z1) / 2), down);
  const foot = ray.intersectObject(terrain, true)[0]?.point ?? spots[0];
  const blowing = {}; // which winds are known for the hour
  const REACH = 280, near = outlineTop(foot, REACH); // the highest ground that an arrow can touch as it turns
  const HIGH = { ground: near + 150, open: near + 560 };
  const arrows = Object.fromEntries(["open", "ground"].map((key) => {
    const group = new T.Group(), skin = new T.MeshLambertMaterial();
    const shaft = new T.Mesh(new T.CylinderGeometry(38, 38, 330, 28), skin), head = new T.Mesh(new T.ConeGeometry(112, 260, 36), skin);
    shaft.rotation.x = head.rotation.x = -Math.PI / 2; // their long side lies along -z, which is north
    shaft.position.z = 135; head.position.z = -160;
    group.add(shaft, head);
    group.scale.setScalar(0.85);
    group.position.copy(foot).setY(HIGH[key]);
    group.visible = false;
    scene.add(group);
    return [key, { group, skin }];
  }));

  /* The lines from the labels to their spots: flat strips that face the viewer, as far away as the spot and a bit nearer at the label. */
  const LIFT = 150; // drawn this much nearer, so that trees and bumps at a spot don't cut its line
  const strips = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  const LEAN = 600; // how much nearer the label's end is, so that the slope in front of a spot in view doesn't cut its line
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

  /* Sun and moon: on a small dome over the middle, in their true directions. Their size and distance are only signs. */
  const DOME = 1000, crown = foot.clone().setY(outlineTop(foot, DOME) + 60);
  const onDome = ({ height, azimuth }) => {
    const h = (height * Math.PI) / 180, a = (azimuth * Math.PI) / 180;
    return new T.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h)).multiplyScalar(DOME).add(crown);
  };
  const DOTS = 60, turned = new T.Matrix4();
  const bodies = Object.fromEntries([["sun", 88], ["moon", 78]].map(([key, size]) => {
    const ball = new T.Mesh(new T.SphereGeometry(size, 32, 24), new T.MeshBasicMaterial({ vertexColors: key === "moon" }));
    const halo = new T.Mesh(new T.SphereGeometry(size * 1.4, 32, 24), new T.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false }));
    const path = new T.InstancedMesh(new T.SphereGeometry(13, 8, 6), new T.MeshBasicMaterial(), DOTS);
    path.frustumCulled = false;
    for (const o of [ball, halo, path]) { o.visible = false; scene.add(o); }
    return [key, { ball, halo, path, el: box.querySelector(`[data-body="${key}"]`) }];
  }));
  /** Colors the moon as it looks from the ground. The ball always turns this side to the viewer. */
  function drawPhase(phase) {
    const { geometry } = bodies.moon.ball, n = geometry.attributes.normal, turn = phase * 2 * Math.PI, color = [];
    for (let i = 0; i < n.count; i++) color.push(...(n.getX(i) * Math.sin(turn) - n.getZ(i) * Math.cos(turn) > 0 ? [0.93, 0.91, 0.82] : [0.1, 0.12, 0.2]));
    geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  }
  const shown = { wind: true, labels: true, bodies: false, shade: true };
  let sky = null, ground = null, fetched = plain;

  const wide = Math.ceil((box3.x1 - box3.x0) / CELL) + 1, deep = Math.ceil((box3.z1 - box3.z0) / CELL) + 1;
  const picture = new T.DataTexture(new Uint8Array(wide * deep), wide, deep, T.RedFormat);
  picture.minFilter = picture.magFilter = T.LinearFilter;
  picture.needsUpdate = true;
  shade.uShade.value = picture;
  shade.uShadeBox.value = [box3.x0 - CELL / 2, box3.z0 - CELL / 2, 1 / (wide * CELL), 1 / (deep * CELL)];

  /** How bright the light and the shade are: warm by a low sun, blue at night, and a little brighter under a full moon. */
  function lightOf({ sun, moon, phase }) {
    const day = Math.min(1, Math.max(0, (sun.height + 6) / 6)), high = Math.min(1, Math.max(0, sun.height / 15));
    const full = moon.height > 0 ? (1 - Math.cos(phase * 2 * Math.PI)) / 2 : 0;
    const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
    const dark = mix([0.13, 0.16, 0.27], [0.27, 0.33, 0.48], day);
    if (sun.height > -0.3) return { from: sun, lit: mix([1.05, 0.72, 0.45], [1.12, 1.07, 0.98], high), dark };
    return full > 0.1 ? { from: moon, lit: mix(dark, [0.36, 0.42, 0.6], full * (1 - day)), dark } : { from: null, lit: dark, dark };
  }
  let running = false, wanted = null;
  /** Works out the shade in small steps between frames, so that a slow phone can go on turning the model. A newer time waits until the running one shows. */
  function castShade() {
    if (!sky || !shown.shade || !ground) { shade.uLit.value.setRGB(1, 1, 1); shade.uDark.value.setRGB(1, 1, 1); wanted = null; draw(); return; }
    wanted = lightOf(sky);
    if (!running) step();
  }
  function step() {
    const { from, lit, dark } = wanted, next = new Uint8Array(wide * deep);
    wanted = null;
    running = true;
    let row = from ? 0 : deep;
    const work = () => {
      const end = performance.now() + 7;
      for (; row < deep && performance.now() < end; row++) {
        for (let i = 0; i < wide; i++) next[row * wide + i] = 255 * ground.light(box3.x0 + i * CELL, box3.z0 + row * CELL, from.azimuth, from.height);
      }
      if (row < deep) { setTimeout(work); return; }
      running = false;
      if (shown.shade) {
        picture.image.data.set(next);
        picture.needsUpdate = true;
        shade.uLit.value.setRGB(...lit); shade.uDark.value.setRGB(...dark);
        draw();
      }
      if (wanted) step();
    };
    work();
  }
  /* The lifts. Their view opens from 0 to 1: the weather goes, the mountain grows, and each lift gets the color of its status, from the bottom up. */
  let amount = 0, lifted = false, moving = 0, home = null;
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
    const taken = [".views", ".credits", ".liftcard", ".liftsync"].map((s) => box.querySelector(s)).filter((el) => el?.offsetParent).map(rect);
    const title = box.parentElement.querySelector(".title"), button = box.parentElement.querySelector(".liftbtn");
    for (const el of [title, button]) if (el) taken.push({ x: 0, y: 0, w: 0, h: 0, ...rect(el) });
    const ropesAt = cables.flatMap((c) => c.parts.flatMap((part) => part.seen ?? []));
    const spots = [0.5, 0.3, 0.7, 0.15, 0.88].flatMap((f) => [[f, 1], [f, -1]]);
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
    shade.uLifts.value = amount;
    strips.material.opacity = left;
    strips.visible = left > 0;
    for (const [key, { group }] of Object.entries(arrows)) { group.visible = Boolean(blowing[key]) && shown.wind && left > 0; group.scale.setScalar(0.85 * Math.max(0.01, left)); }
    drawBodies();
  }
  function drawBodies() {
    const left = Math.max(0, 1 - amount * 2.5);
    for (const key of ["sun", "moon"]) {
      const { ball, halo, path } = bodies[key], on = shown.bodies && sky?.[key]?.height > 0 && left > 0;
      ball.visible = halo.visible = Boolean(on);
      path.visible = Boolean(sky && shown.bodies && left > 0);
      ball.scale.setScalar(Math.max(0.01, left)); halo.scale.setScalar(Math.max(0.01, left));
    }
  }
  function drawSky() {
    drawBodies();
    for (const key of ["sun", "moon"]) {
      const { ball, halo, path } = bodies[key], at = sky?.[key], on = shown.bodies && at?.height > 0;
      if (on) { ball.position.copy(onDome(at)); halo.position.copy(ball.position); }
      if (!sky) continue;
      const way = sky[`${key}Path`], gap = Math.max(3, way.length / DOTS); // half an hour, or more on a long way
      path.count = Math.min(DOTS, Math.ceil(way.length / gap));
      for (let i = 0; i < path.count; i++) { const v = onDome(way[Math.floor(i * gap)]); path.setMatrixAt(i, turned.makeTranslation(v.x, v.y, v.z)); }
      path.instanceMatrix.needsUpdate = true;
    }
    if (sky) drawPhase(sky.phase);
    if (shown.shade && sky && !fetched) { // after the forecast, which it would slow down
      fetched = true;
      load(resort.ground).then((data) => { ground = readGround(data); castShade(); }).catch((error) => console.warn(error)); // the rest works without shadows
    }
    castShade();
  }

  const controls = new T.OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: false, minPolarAngle: 0.5, maxPolarAngle: 1.45, rotateSpeed: 0.6 });
  /* A finger on the 3D view only turns the mountain and never scrolls the page (style.css sets the rest of the box). When it starts on a label, the drag is handed on to the canvas once it moves, so a tap still presses the label. */
  let press = null;
  box.addEventListener("pointerdown", (e) => { press = e.pointerType === "touch" && e.isPrimary && e.target !== canvas && !e.target.closest(".views, .liftcard, .credits") ? e : null; });
  box.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.pointerId || Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) < 8) return;
    press = null;
    const { pointerId, pointerType, isPrimary, clientX, clientY } = e;
    canvas.dispatchEvent(new PointerEvent("pointerdown", { pointerId, pointerType, isPrimary, clientX, clientY, button: 0, buttons: 1 }));
  });
  outline.push(arrows.open.group.position.clone().add(new T.Vector3(0, 130, 0))); // the arrow must fit in the view too
  const domeTop = crown.clone().add(new T.Vector3(0, DOME, 0));
  const middle = new T.Vector3((box3.x0 + box3.x1) / 2, box3.y0 + (box3.y1 - box3.y0) * 0.42, (box3.z0 + box3.z1) / 2);
  let zoom = 1;

  /** How far away the camera must be, and how far the picture must move, to fit the mountain as the first view shows it into the part of the box that is free: beside the labels, or nearly all of it in the lift view. */
  function fit(w, h) {
    const narrow = w < 600, left = lifted ? 0 : box.querySelector(".bands").offsetWidth + (narrow ? -12 : 40), right = lifted ? (narrow ? 4 : 0) : narrow ? 18 : 20; // on a phone only the chosen box is that wide, so the mountain can come closer
    const [top, bottom] = lifted ? (narrow ? [66, 34] : [14, 24]) : narrow ? [8, 18] : [50, 50]; // the same above and below, so the middle is level with the middle of the labels
    const room = { w: w - left - right, h: h - top - bottom };
    const away = new T.Vector3(...MAP_VIEW).normalize(), was = camera.position.clone(), p = new T.Vector3(), wasZoom = camera.zoom;
    const points = shown.bodies && !lifted ? [...outline, domeTop] : outline;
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
    let close = outline.reduce((most, v) => Math.max(most, p.copy(v).sub(middle).dot(away)), -Infinity) + 200, far = Math.hypot(W, D) * 10;
    for (let i = 0; i < 16; i++) { const half = (close + far) / 2; if (fits(half)) far = half; else close = half; }
    fits(far);
    camera.position.copy(was);
    camera.zoom = wasZoom;
    // Put the middle of what shows into the middle of the room.
    const cx = (((x0 + x1) / 2 + 1) / 2) * w, cy = ((1 - (y0 + y1) / 2) / 2) * h;
    return { far, ox: cx - (left + room.w / 2), oy: cy - (top + room.h / 2) };
  }
  const angles = (v) => ({ turn: Math.atan2(v.x, v.z), tilt: Math.acos(v.y / v.length()) });
  const HOME = angles(new T.Vector3(...MAP_VIEW));
  let pose = { ...HOME, far: 1, ox: 0, oy: 0, zoom: 1 };
  function stand(w, h) {
    const { turn, tilt, far, ox, oy } = pose;
    camera.zoom = pose.zoom;
    camera.setViewOffset(w, h, ox, oy, w, h);
    camera.position.set(Math.sin(tilt) * Math.sin(turn), Math.cos(tilt), Math.sin(tilt) * Math.cos(turn)).multiplyScalar(far).add(middle);
    camera.lookAt(middle);
    controls.target.copy(middle);
    controls.update();
    camera.updateMatrixWorld();
  }
  /** Gives the canvas the size of its box. Answers false while the box has none. */
  function size() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return false;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    return [w, h];
  }
  /** Fits the mountain into its room. A turned mountain keeps its angle and size. */
  function frame() {
    if (moving) return; // the next step of the movement does it
    const room = size();
    if (!room) return;
    pose = { ...pose, ...fit(...room), zoom };
    stand(...room);
    draw();
  }
  function look(change) {
    if (moving) return;
    if (change === "home") { zoom = 1; Object.assign(pose, HOME); } else zoom = Math.min(3, Math.max(0.7, zoom * change));
    frame();
  }
  /** Opens or closes the lift view. It can turn back halfway. */
  function openLifts(open) {
    if (open === lifted) return;
    lifted = open;
    if (open && !moving) home = { turn: pose.turn, tilt: pose.tilt, zoom }; // to return to
    const to = open ? { ...HOME, zoom: 1 } : home, start = { ...pose }, from = amount, began = performance.now(), me = ++moving;
    const time = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : OPENING * Math.max(0.3, Math.abs((open ? 1 : 0) - amount));
    start.turn += Math.round((to.turn - start.turn) / (2 * Math.PI)) * 2 * Math.PI; // the short way round
    controls.enabled = false;
    const step = () => {
      if (me !== moving) return; // turned back
      const part = time ? Math.min(1, (performance.now() - began) / time) : 1, f = part * part * (3 - 2 * part), room = size();
      setAmount(from + ((open ? 1 : 0) - from) * f);
      if (room) {
        const end = { ...to, ...fit(...room) };
        for (const key of Object.keys(pose)) pose[key] = start[key] + (end[key] - start[key]) * f;
        stand(...room);
        render();
      }
      if (part < 1) { requestAnimationFrame(step); return; }
      moving = 0;
      zoom = to.zoom;
      Object.assign(pose, { turn: to.turn, tilt: to.tilt });
      controls.enabled = true;
      frame();
    };
    step();
  }

  /* Drawing, only while the mountain is on the screen. */
  const labels = resort.bands.map((_, n) => box.querySelector(`.bands [data-band="${n}"]`));
  const tags = { snow: { el: box.querySelector(".tag-snow"), points: [], m: null }, zero: { el: box.querySelector(".tag-zero"), points: [], m: null } };
  const p = new T.Vector3();
  const screen = (v) => { p.copy(v).project(camera); return [((p.x + 1) / 2) * box.clientWidth, ((1 - p.y) / 2) * box.clientHeight]; };
  let queued = false, seen = true;
  const draw = () => { if (!queued && seen) { queued = true; requestAnimationFrame(render); } };

  function render() {
    queued = false;
    const az = controls.getAzimuthalAngle() - 0.8; // the light follows the view, so no side goes black
    sun.position.set(Math.sin(az) * 3000, 2400, Math.cos(az) * 3000);
    camera.updateMatrixWorld(); // turning has moved it
    if (strips.visible) drawLines();
    drawRopes();
    bodies.moon.ball.quaternion.copy(camera.quaternion);
    renderer.render(scene, camera);
    if (amount < 1) place2d(); else turnCompass();
    if (ropes.visible) placeNames();
  }

  /** Puts the labels and tags where the model is now. */
  function place2d() {
    const H = box.clientHeight, blown = shown.wind && shown.labels ? Object.values(arrows).filter((a) => a.group.visible) : [], buttons = box.querySelector(".views").offsetHeight;
    for (const { el, ball } of Object.values(bodies)) {
      el.hidden = !ball.visible;
      if (ball.visible) { const [x, y] = screen(ball.position); el.style.transform = `translate(${(x - 18).toFixed(1)}px, ${(y - 18).toFixed(1)}px)`; }
    }
    const right = box.clientWidth, list = box.querySelector(".bands"), left = list.offsetLeft + list.offsetWidth + 4, taken = []; // the boxes cover what is left of them
    if (blown.length) { // one label for both winds, always just above the upper arrow, over the lines and dots
      const upper = blown.reduce((a, b) => (b.group.position.y > a.group.position.y ? b : a)), el = box.querySelector(".tag-wind"), w = el.offsetWidth, h = el.offsetHeight;
      const edge = [[0, 0, -290], [0, 112, -30], [0, 38, 300]].map((v) => screen(upper.group.localToWorld(new T.Vector3(...v))));
      const y = Math.max(0, Math.min(...edge.map((e) => e[1])) - h - 10), room = right - (y < buttons + 8 ? 50 : 0) - w;
      const x = Math.min(room, screen(upper.group.position)[0] - w / 2);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      taken.push({ x, y, w, h });
      for (const { group } of blown) { const [ax, ay] = screen(group.position), r = Math.hypot(edge[0][0] - edge[2][0], edge[0][1] - edge[2][1]) / 2; taken.push({ x: ax - r, y: ay - 12, w: 2 * r, h: 24 }); }
    }

    const edgeAt = (y) => (y < buttons + 8 ? right - 50 : right); // the buttons are up there
    const put = [];
    for (const tag of [tags.zero, tags.snow]) {
      if (tag.m == null) continue;
      let best = null, least = null; // the right and left ends of the line
      for (const q of tag.points) { const s = screen(q); if (!best || s[0] > best[0]) best = s; if (!least || s[0] < least[0]) least = s; }
      const w = tag.el.offsetWidth, h = tag.el.offsetHeight;
      const covers = ([x, y]) => taken.some((t) => x < t.x + t.w && x + w > t.x && y < t.y + t.h && y + h > t.y);
      if (best && covers([Math.min(edgeAt(best[1] - h / 2) - w, best[0] + 8), best[1] - h / 2]) && !covers([least[0] - w - 8, least[1] - h / 2])) best = [least[0] - w - 16, least[1]]; // a wind label is there
      best ??= tag.m * up > box3.y1 ? [right - w - 64, 52] : [right - w - 8, H - 70]; // the line is above or below the mountain: beside the buttons, or over the credits
      put.push({ el: tag.el, x: Math.max(left, Math.min(right - w, best[0] + 8)), y: Math.min(H - h, Math.max(0, best[1] - h / 2)), w, h });
    }
    for (const t of put) {
      const wind = blown.length && taken[0]; // never under the wind label: just below it instead
      if (wind && t.x < wind.x + wind.w && t.x + t.w > wind.x && t.y < wind.y + wind.h && t.y + t.h > wind.y) t.y = wind.y + wind.h + 3;
      t.x = Math.max(left, Math.min(edgeAt(t.y) - t.w, t.x));
    }
    if (put.length === 2 && Math.abs(put[0].y - put[1].y) < put[0].h + 4) { // the freezing level is the higher one
      const mid = (put[0].y + put[1].y) / 2, half = (put[0].h + 4) / 2;
      put[0].y = Math.max(0, mid - half); put[1].y = put[0].y + 2 * half;
    }
    for (const t of put) t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px)`;
    turnCompass();
  }
  const turnCompass = () => box.querySelector(".compass").style.setProperty("--turn", `${((controls.getAzimuthalAngle() * 180) / Math.PI).toFixed(1)}deg`);

  controls.addEventListener("change", () => { if (!moving) Object.assign(pose, angles(camera.position.clone().sub(middle))); draw(); });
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
  busy("drawing the mountain");
  box.prepend(canvas);
  box.classList.add("solid");
  look("home");
  return {
    copyright, look, openLifts,
    /** The lifts as { id, modelNames, color, dashed, tag }, with `tag` the button that names one, and the chosen one's id. */
    setLifts(list, chosen) {
      const spots = new Map(cables.map((c) => [c.id, c.spot]));
      picked = chosen;
      cables = list.map(({ id, modelNames, color, dashed, tag, length_m }) => ({ id, dashed, tag, long: length_m, spot: spots.get(id), color: new T.Color(color), parts: modelNames.map(partOf).filter(Boolean) }));
      draw();
    },
    /** Call it when the labels have changed. */
    draw() { place2d(); draw(); },
    /** The weather to show: snow line and freezing level in metres, winds as { wind, dir } in km/h or null. */
    update({ line, freezing, winds, sky: now }) {
      sky = now;
      drawSky();
      for (const [tag, m, uniform] of [[tags.snow, line, lines.uSnow], [tags.zero, freezing, lines.uZero]]) {
        if (tag.m === m) continue;
        tag.m = m;
        tag.points = m == null ? [] : contour(m * up);
        uniform.value = m == null ? -1e6 : m * up;
      }
      for (const [key, { group, skin }] of Object.entries(arrows)) {
        const w = winds[key];
        blowing[key] = w?.dir != null;
        group.visible = blowing[key] && shown.wind && amount < 0.4;
        if (!blowing[key]) continue;
        group.rotation.y = (-(w.dir + 180) * Math.PI) / 180;
        group.updateMatrixWorld();
        skin.color.set(windColor(w.wind)).offsetHSL(0, 0.12, -0.17); // stronger than the chips, to stand out from the snow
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
    /** Shows or hides the wind arrows, their labels, the sun and moon, and the shade: show({ labels: false }). */
    show(change) {
      const { bodies: had } = shown;
      Object.assign(shown, change);
      for (const [key, { group }] of Object.entries(arrows)) group.visible = Boolean(blowing[key]) && shown.wind && amount < 0.4;
      box.classList.toggle("nowind", !(shown.wind && shown.labels));
      drawSky();
      if (shown.bodies !== had) frame(); // their dome needs some room
      place2d();
      draw();
    },
    theme(name) {
      const c = COLORS[name];
      const css = getComputedStyle(document.documentElement);
      paint.pin.set(css.getPropertyValue("--pin").trim()); paint.rim.set(css.getPropertyValue("--bg").trim());
      for (const key of ["sun", "moon"]) {
        const color = css.getPropertyValue(`--${key}`).trim();
        bodies[key].path.material.color.set(color); bodies[key].halo.material.color.set(color);
      }
      bodies.sun.ball.material.color.set("#ffc53d");
      hemi.color.set(c.sky); hemi.groundColor.set(c.ground);
      lines.uZeroColor.value.set(c.freezing);
      draw();
    },
  };
}
