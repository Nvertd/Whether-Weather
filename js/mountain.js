// The mountain in 3D, with the weather of each altitude beside it.
// The labels are plain buttons. Without WebGL or the model they show as a list.
import * as T from "../vendor/three.js";
import { windColor } from "./scales.js";

const COLORS = {
  dark: { sky: "#e6eefb", ground: "#4a4d55", freezing: "#6f86ff" },
  light: { sky: "#ffffff", ground: "#aab3c4", freezing: "#2f59d9" },
};
const ARROWS = 36;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** The model as bytes, from its file or from a data address. */
async function bytes(url) {
  if (url.startsWith("data:")) return Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0)).buffer;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`The mountain model answered ${res.status}`);
  return res.arrayBuffer();
}

/**
 * Starts the 3D view in `box`, which already holds the labels ([data-band]), an SVG for the
 * leader lines, two tags (.tag-snow, .tag-zero) and a .compass. Returns { update, theme, look }.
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

  /* Heights of the ground, in cells, for the wind. */
  const CELL = 80, ground = new Map(), corners = [];
  const cell = (x, z) => `${Math.round(x / CELL)},${Math.round(z / CELL)}`;
  const box3 = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: Infinity, y1: -Infinity };
  terrain.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, v = new T.Vector3(), list = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      list.push(v.clone());
      ground.set(cell(v.x, v.z), Math.max(v.y, ground.get(cell(v.x, v.z)) ?? 0));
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

  /** Points where the ground has this height, to find the end of a line on the screen. */
  function contour(y) {
    const points = [];
    for (const [a, b] of corners) {
      if ((a.y - y) * (b.y - y) < 0) points.push(a.clone().lerp(b, (y - a.y) / (b.y - a.y)));
    }
    return points;
  }

  /* Wind: flat arrows that drift over the ground. */
  const flat = (r, y) => { // r is the width of the dark rim
    const w = 14 + r, back = 90 + r, neck = -20 + r, wide = 48 + 2 * r, tip = -100 - 2 * r, g = new T.BufferGeometry();
    return g.setAttribute("position", new T.Float32BufferAttribute([-w, y, back, w, y, back, w, y, neck, -w, y, back, w, y, neck, -w, y, neck, -wide, y, neck, wide, y, neck, 0, y, tip], 3));
  };
  const arrows = new T.InstancedMesh(flat(0, 0), new T.MeshBasicMaterial({ side: T.DoubleSide }), ARROWS);
  const rims = new T.InstancedMesh(flat(7, -6), new T.MeshBasicMaterial({ side: T.DoubleSide, color: "#202225" }), ARROWS);
  arrows.frustumCulled = rims.frustumCulled = false;
  scene.add(arrows, rims);
  const W = box3.x1 - box3.x0, D = box3.z1 - box3.z0;
  const flock = Array.from({ length: ARROWS }, (_, i) => ({ u: (i * 0.618034) % 1, v: (i + 0.5) / ARROWS }));
  const wind = { speed: 0, dir: null };
  let drift = 0;
  const m4 = new T.Matrix4(), turn = new T.Quaternion(), size = new T.Vector3(), at = new T.Vector3(), yAxis = new T.Vector3(0, 1, 0);
  function blow() {
    rims.visible = arrows.visible = wind.dir != null && wind.speed >= 1;
    if (!arrows.visible) return;
    const to = ((wind.dir + 180) * Math.PI) / 180, dx = Math.sin(to), dz = -Math.cos(to);
    turn.setFromAxisAngle(yAxis, -to);
    const wrap = (n) => ((n % 1) + 1) % 1;
    flock.forEach((a, i) => {
      const u = wrap(a.u + (dx * drift) / W), v = wrap(a.v + (dz * drift) / D);
      const x = box3.x0 + u * W, z = box3.z0 + v * D, y = ground.get(cell(x, z));
      const edge = Math.min(u, 1 - u, v, 1 - v) * 12; // grow in and out at the edges
      const s = y == null ? 0 : Math.min(1, edge) * (1.2 + Math.min(1, wind.speed / 60));
      m4.compose(at.set(x, (y ?? 0) + 110 * up, z), turn, size.setScalar(s));
      arrows.setMatrixAt(i, m4);
      rims.setMatrixAt(i, m4);
    });
    arrows.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true;
  }

  /* Where each altitude's label points: its station on the ground. */
  const ray = new T.Raycaster(), down = new T.Vector3(0, -1, 0);
  const spots = resort.bands.map((b) => {
    const [x, z] = place(b.at);
    ray.set(new T.Vector3(x, 1e5, z), down);
    return new T.Vector3(x, ray.intersectObject(terrain, true)[0]?.point.y ?? b.m * up, z);
  });

  const controls = new T.OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: false, minPolarAngle: 0.5, maxPolarAngle: 1.45, rotateSpeed: 0.6 });
  canvas.style.touchAction = "pan-y"; // a finger moving up or down still scrolls the page
  const middle = new T.Vector3((box3.x0 + box3.x1) / 2, box3.y0 + (box3.y1 - box3.y0) * 0.42, (box3.z0 + box3.z1) / 2);
  let zoom = 1;

  /** Fits the mountain into the part of the box that the labels leave free, seen from the present side. */
  function frame() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const narrow = w < 600, side = box.querySelector(".bands").offsetWidth + (narrow ? 10 : 40), left = narrow ? 0 : 20, top = 12;
    const room = { w: w - side - left, h: h - top - (narrow ? 66 : 12) };
    camera.aspect = w / h;
    camera.setViewOffset(w, h, 0, 0, w, h);
    const away = camera.position.clone().sub(controls.target).normalize();
    const p = new T.Vector3();
    let far = Math.hypot(W, D) * 2.5, x0, x1, y0, y1;
    for (let i = 0; i < 6; i++) {
      camera.position.copy(middle).addScaledVector(away, far);
      camera.lookAt(middle);
      camera.updateMatrixWorld();
      x0 = y0 = Infinity; x1 = y1 = -Infinity;
      for (const v of outline) {
        p.copy(v).project(camera);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
      }
      far *= Math.max(((x1 - x0) * w) / 2 / room.w, ((y1 - y0) * h) / 2 / room.h);
    }
    // Put the middle of what shows into the middle of the room.
    const cx = (((x0 + x1) / 2 + 1) / 2) * w, cy = ((1 - (y0 + y1) / 2) / 2) * h;
    camera.setViewOffset(w, h, cx - (left + room.w / 2), cy - (top + room.h / 2), w, h);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    controls.target.copy(middle);
    controls.update();
    draw();
  }
  function look(change) {
    if (change === "home") {
      zoom = 1;
      // From the valley, a little from the south. A narrow box looks along the slope.
      camera.position.copy(middle).add(box.clientWidth < 600 ? new T.Vector3(1, 0.75, 0.25) : new T.Vector3(0.8, 0.5, 1));
      controls.target.copy(middle);
    } else zoom = Math.min(3, Math.max(0.7, zoom * change));
    frame();
  }

  /* Drawing, only while the mountain is on the screen. */
  const leaders = box.querySelector(".leaders"), labels = resort.bands.map((_, n) => box.querySelector(`.bands [data-band="${n}"]`));
  const tags = { snow: { el: box.querySelector(".tag-snow"), points: [], m: null }, zero: { el: box.querySelector(".tag-zero"), points: [], m: null } };
  const p = new T.Vector3();
  const screen = (v) => { p.copy(v).project(camera); return [((p.x + 1) / 2) * box.clientWidth, ((1 - p.y) / 2) * box.clientHeight]; };
  let queued = false, seen = true, last = 0;
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };

  function render(time) {
    queued = false;
    const moving = seen && !document.hidden && arrows.visible && !calm.matches;
    if (moving && time - last < 30) return draw(); // 30 pictures a second are plenty
    if (moving) drift += (Math.min(100, time - last) / 1000) * (60 + wind.speed * 9);
    last = time;
    blow();
    const az = controls.getAzimuthalAngle() - 0.8; // the light follows the view, so no side goes black
    sun.position.set(Math.sin(az) * 3000, 2400, Math.cos(az) * 3000);
    renderer.render(scene, camera);
    place2d();
    if (moving) draw();
  }

  /** Puts labels, leader lines and tags where the model is now. */
  function place2d() {
    const H = box.clientHeight, gap = 6, column = box.querySelector(".bands");
    const order = spots.map((s, n) => ({ n, dot: screen(s), h: labels[n].offsetHeight })).sort((a, b) => b.n - a.n); // the highest first
    // Each label at the height of its station, pushed apart where they would touch.
    let y = 0;
    for (const o of order) { o.y = Math.max(y, o.dot[1] - o.h / 2); y = o.y + o.h + gap; }
    let limit = H;
    for (const o of [...order].reverse()) { o.y = Math.max(0, Math.min(o.y, limit - o.h)); limit = o.y - gap; }
    const x = column.offsetLeft;
    leaders.innerHTML = order.map((o) => {
      labels[o.n].style.transform = `translateY(${o.y.toFixed(1)}px)`;
      const on = labels[o.n].getAttribute("aria-pressed") === "true" ? "on" : "", ly = o.y + o.h / 2, [dx, dy] = o.dot;
      return `<path class="${on}" d="M${dx.toFixed(1)} ${dy.toFixed(1)}L${(x - 18).toFixed(1)} ${ly.toFixed(1)}H${x}"/><circle class="${on}" cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${on ? 6 : 4.5}"/>`;
    }).join("");

    const put = [];
    for (const tag of [tags.zero, tags.snow]) {
      if (tag.m == null) continue;
      let best = null;
      for (const q of tag.points) { const s = screen(q); if (!best || s[0] < best[0]) best = s; }
      const w = tag.el.offsetWidth, h = tag.el.offsetHeight;
      best ??= [w + 8, tag.m * up > box3.y1 ? h : H - h]; // the line is above or below the mountain
      put.push({ el: tag.el, x: Math.max(0, best[0] - w - 8), y: Math.min(H - h, Math.max(0, best[1] - h / 2)), h });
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
    copyright, look, draw,
    /** The weather to show: snow line and freezing level in metres, wind in km/h and where it comes from. */
    update({ line, freezing, speed, dir }) {
      for (const [tag, m, uniform] of [[tags.snow, line, lines.uSnow], [tags.zero, freezing, lines.uZero]]) {
        if (tag.m === m) continue;
        tag.m = m;
        tag.points = m == null ? [] : contour(m * up);
        uniform.value = m == null ? -1e6 : m * up;
      }
      Object.assign(wind, { speed: speed ?? 0, dir });
      arrows.material.color.set(windColor(speed ?? 0));
      blow();
      draw();
    },
    theme(name) {
      const c = COLORS[name];
      hemi.color.set(c.sky); hemi.groundColor.set(c.ground);
      lines.uZeroColor.value.set(c.freezing);
      draw();
    },
  };
}
