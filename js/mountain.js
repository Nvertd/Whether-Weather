// The mountain in 3D, with the weather of each altitude beside it.
// The lines to the labels are drawn in the scene, so that the mountain covers what is behind it.
// The labels are plain buttons. Without WebGL or the model they show as a list.
import * as T from "../vendor/three.js";
import { windColor } from "./scales.js";

const COLORS = {
  dark: { sky: "#e6eefb", ground: "#4a4d55", freezing: "#6f86ff" },
  light: { sky: "#ffffff", ground: "#aab3c4", freezing: "#2f59d9" },
};
const MAP_VIEW = [0.91, 0.62, -0.42]; // where the resort's trail map is drawn from, fitted to five stations on its 2022-23 edition

/** The model as bytes, from its file or from a data address. */
async function bytes(url) {
  if (url.startsWith("data:")) return Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0)).buffer;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The mountain model answered ${res.status}`);
  return res.arrayBuffer();
}

/**
 * Starts the 3D view in `box`, which already holds the labels ([data-band]), tags (.tag-snow, .tag-zero, .tag-wind) and a .compass. Returns { update, theme, look }.
 */
export async function startMountain(box, resort, url) {
  const gltf = await new T.GLTFLoader().parseAsync(await bytes(url), "");
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  const { extras = {}, copyright = "" } = gltf.asset;
  const up = extras.vertical_scale ?? 1; // the model's height is altitude times this
  const [lat0, lon0] = extras.origin_lat_lon, [perLat, perLon] = extras.meters_per_degree_lat_lon;
  const place = ([lat, lon]) => [(lon - lon0) * perLon, (lat0 - lat) * perLat]; // x east, z south

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 1, 100, 40000);
  const hemi = new T.HemisphereLight("#fff", "#555", 1.6), sun = new T.DirectionalLight("#fff4e2", 2.4);
  const model = gltf.scene;
  scene.add(model, hemi, sun);
  model.updateMatrixWorld(true);
  const terrain = model.getObjectByName("terrain");

  /* The snow line and the freezing level are drawn on the ground itself, in the shader. */
  const lines = { uSnow: { value: -1e6 }, uZero: { value: -1e6 }, uZeroColor: { value: new T.Color() } };
  // The snow line is dark with a white rim, so that it shows on snow and rock, and all white on the dark sides.
  const drawn = new Set();
  for (const name of ["terrain", "base", "runs"]) {
    model.getObjectByName(name)?.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.geometry.attributes.normal) o.material.flatShading = true;
      if (drawn.has(o.material)) return;
      drawn.add(o.material);
      o.material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, lines);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;");
        s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot; uniform float uSnow, uZero; uniform vec3 uZeroColor;")
          .replace("#include <opaque_fragment>", `#include <opaque_fragment>
            float px = max(fwidth(vSpot.y), 0.001);
            float a = abs(vSpot.y - uZero) / px, b = abs(vSpot.y - uSnow) / px;
            if (fract((vSpot.x + vSpot.z) / 150.0) > 0.68) b = 99.0; // dashes, so it isn't taken for a run
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), 0.9 * (1.0 - smoothstep(3.0, 4.5, min(a, b))));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, uZeroColor, 1.0 - smoothstep(1.3, 2.3, a));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, diffuse.g < 0.03 ? vec3(1.0) : vec3(0.012, 0.014, 0.02), 1.0 - smoothstep(1.3, 2.3, b));`);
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
    return Math.max(...corners.flat().filter((v) => Math.hypot(v.x - x, v.z - z) < reach).map((v) => v.y));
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
    const column = box.querySelector(".bands"), x = column.offsetLeft + column.offsetWidth;
    return spots.map((s, n) => ({ n, shown: labels[n].offsetParent, dot: screen(s), x, y: column.offsetTop + labels[n].offsetTop + labels[n].offsetHeight / 2, on: labels[n].getAttribute("aria-pressed") === "true" }))
      .filter((pin) => pin.shown) // a folded altitude has no line
      .sort((a, b) => a.on - b.on); // the chosen one on top
  }

  const controls = new T.OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: false, minPolarAngle: 0.5, maxPolarAngle: 1.45, rotateSpeed: 0.6 });
  canvas.style.touchAction = "pan-y"; // a finger moving up or down still scrolls the page
  outline.push(arrows.open.group.position.clone().add(new T.Vector3(0, 130, 0))); // the arrow must fit in the view too
  const middle = new T.Vector3((box3.x0 + box3.x1) / 2, box3.y0 + (box3.y1 - box3.y0) * 0.42, (box3.z0 + box3.z1) / 2);
  let zoom = 1;

  /** Fits the mountain, as the first view shows it, into the part of the box that the labels leave free. A turned mountain keeps its angle and that size. */
  function frame() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const narrow = w < 600, left = box.querySelector(".bands").offsetWidth + (narrow ? 14 : 40), top = narrow ? 32 : 50; // the same above and below, so the middle is level with the middle of the labels
    const room = { w: w - left - (narrow ? 4 : 20), h: h - 2 * top };
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, 0, w, h);
    const from = camera.position.clone().sub(controls.target).normalize(), away = new T.Vector3(...MAP_VIEW).normalize();
    const p = new T.Vector3();
    let x0, x1, y0, y1;
    const fits = (far) => { // whether the mountain is small enough from this far away
      camera.position.copy(middle).addScaledVector(away, far);
      camera.lookAt(middle);
      camera.updateMatrixWorld();
      x0 = y0 = Infinity; x1 = y1 = -Infinity;
      for (const v of outline) {
        p.copy(v).project(camera);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      return ((x1 - x0) * w) / 2 <= room.w && ((y1 - y0) * h) / 2 <= room.h;
    };
    // The nearest place that fits, never inside the mountain.
    let close = Math.max(...outline.map((v) => p.copy(v).sub(middle).dot(away))) + 200, far = Math.hypot(W, D) * 10;
    for (let i = 0; i < 16; i++) { const half = (close + far) / 2; if (fits(half)) far = half; else close = half; }
    fits(far);
    // Put the middle of what shows into the middle of the room.
    const cx = (((x0 + x1) / 2 + 1) / 2) * w, cy = ((1 - (y0 + y1) / 2) / 2) * h;
    camera.setViewOffset(w, h, cx - (left + room.w / 2), cy - (top + room.h / 2), w, h);
    camera.position.copy(middle).addScaledVector(from, far);
    camera.lookAt(middle);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    controls.target.copy(middle);
    controls.update();
    camera.updateMatrixWorld();
    draw();
  }
  function look(change) {
    if (change === "home") {
      zoom = 1;
      camera.position.copy(middle).add(new T.Vector3(...MAP_VIEW));
      controls.target.copy(middle);
    } else zoom = Math.min(3, Math.max(0.7, zoom * change));
    frame();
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
    drawLines();
    renderer.render(scene, camera);
    place2d();
  }

  /** Puts the labels and tags where the model is now. */
  function place2d() {
    const H = box.clientHeight, blown = Object.values(arrows).filter((a) => a.group.visible);
    const right = box.clientWidth, list = box.querySelector(".bands"), left = list.offsetLeft + list.offsetWidth + 4, taken = []; // the boxes cover what is left of them
    if (blown.length) { // one label for both winds, just above the upper arrow and beside any station it would hide
      const upper = blown.reduce((a, b) => (b.group.position.y > a.group.position.y ? b : a)), el = box.querySelector(".tag-wind"), w = el.offsetWidth, h = el.offsetHeight;
      const edge = [[0, 0, -290], [0, 112, -30], [0, 38, 300]].map((v) => screen(upper.group.localToWorld(new T.Vector3(...v))));
      const y = Math.max(0, Math.min(...edge.map((e) => e[1])) - h - 10), room = right - (y < 185 ? 50 : 0) - w;
      let x = Math.min(room, screen(upper.group.position)[0] - w / 2);
      for (const { dot } of pins()) if (dot[0] > x - 8 && dot[0] < x + w + 8 && dot[1] > y - 8 && dot[1] < y + h + 8) x = dot[0] + 7 <= room + 1 ? dot[0] + 7 : dot[0] - w - 12;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      taken.push({ x, y, w, h });
      for (const { group } of blown) { const [ax, ay] = screen(group.position), r = Math.hypot(edge[0][0] - edge[2][0], edge[0][1] - edge[2][1]) / 2; taken.push({ x: ax - r, y: ay - 12, w: 2 * r, h: 24 }); }
    }

    const put = [];
    for (const tag of [tags.zero, tags.snow]) {
      if (tag.m == null) continue;
      let best = null, least = null; // the right and left ends of the line
      for (const q of tag.points) { const s = screen(q); if (!best || s[0] > best[0]) best = s; if (!least || s[0] < least[0]) least = s; }
      const w = tag.el.offsetWidth, h = tag.el.offsetHeight;
      const covers = ([x, y]) => taken.some((t) => x < t.x + t.w && x + w > t.x && y < t.y + t.h && y + h > t.y);
      if (best && covers([Math.min(right - w, best[0] + 8), best[1] - h / 2]) && !covers([least[0] - w - 8, least[1] - h / 2])) best = [least[0] - w - 16, least[1]]; // a wind label is there
      best ??= tag.m * up > box3.y1 ? [right - w - 64, 52] : [right - w - 8, H - 70]; // the line is above or below the mountain: beside the buttons, or over the credits
      put.push({ el: tag.el, x: Math.max(left, Math.min(right - w, best[0] + 8)), y: Math.min(H - h, Math.max(0, best[1] - h / 2)), h });
    }
    if (put.length === 2 && Math.abs(put[0].y - put[1].y) < put[0].h + 4) { // the freezing level is the higher one
      const mid = (put[0].y + put[1].y) / 2, half = (put[0].h + 4) / 2;
      put[0].y = Math.max(0, mid - half); put[1].y = put[0].y + 2 * half;
    }
    for (const t of put) t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px)`;
    box.querySelector(".compass").style.setProperty("--turn", `${((controls.getAzimuthalAngle() * 180) / Math.PI).toFixed(1)}deg`);
  }

  controls.addEventListener("change", draw);
  new ResizeObserver(frame).observe(box);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) draw(); }).observe(box);
  document.addEventListener("visibilitychange", draw);

  box.prepend(canvas);
  box.classList.add("solid");
  look("home");
  return {
    copyright, look,
    /** Call it when the labels have changed. */
    draw() { place2d(); draw(); },
    /** The weather to show: snow line and freezing level in metres, winds as { wind, dir } in km/h or null. */
    update({ line, freezing, winds }) {
      for (const [tag, m, uniform] of [[tags.snow, line, lines.uSnow], [tags.zero, freezing, lines.uZero]]) {
        if (tag.m === m) continue;
        tag.m = m;
        tag.points = m == null ? [] : contour(m * up);
        uniform.value = m == null ? -1e6 : m * up;
      }
      for (const [key, { group, skin }] of Object.entries(arrows)) {
        const w = winds[key];
        group.visible = w?.dir != null;
        if (!group.visible) continue;
        group.rotation.y = (-(w.dir + 180) * Math.PI) / 180;
        group.updateMatrixWorld();
        skin.color.set(windColor(w.wind)).offsetHSL(0, 0.12, -0.17); // stronger than the chips, to stand out from the snow
      }
      place2d(); // the labels are new, and drawing can take a moment
      draw();
    },
    theme(name) {
      const c = COLORS[name];
      const css = getComputedStyle(document.documentElement);
      paint.pin.set(css.getPropertyValue("--pin").trim()); paint.rim.set(css.getPropertyValue("--bg").trim());
      hemi.color.set(c.sky); hemi.groundColor.set(c.ground);
      lines.uZeroColor.value.set(c.freezing);
      draw();
    },
  };
}
