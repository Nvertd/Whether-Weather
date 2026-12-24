// The mountain in 3D, with the weather of each altitude beside it.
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
 * Starts the 3D view in `box`, which already holds the labels ([data-band]), an SVG for the
 * leader lines, tags (.tag-snow, .tag-zero, [data-wind]) and a .compass. Returns { update, theme, look }.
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

  /* Wind: two round arrows above the middle of the mountain, the open air over the ground, pointing where the wind goes. */
  const W = box3.x1 - box3.x0, D = box3.z1 - box3.z0, ABOVE = { open: 1650 * up, ground: 1250 * up }; // clear of the summit in the first view
  ray.set(new T.Vector3((box3.x0 + box3.x1) / 2, 1e5, (box3.z0 + box3.z1) / 2), down);
  const foot = ray.intersectObject(terrain, true)[0]?.point ?? spots[0];
  const arrows = Object.fromEntries(["open", "ground"].map((key) => {
    const group = new T.Group(), skin = new T.MeshLambertMaterial();
    const shaft = new T.Mesh(new T.CylinderGeometry(38, 38, 330, 28), skin), head = new T.Mesh(new T.ConeGeometry(112, 260, 36), skin);
    shaft.rotation.x = head.rotation.x = -Math.PI / 2; // their long side lies along -z, which is north
    shaft.position.z = 135; head.position.z = -160;
    group.add(shaft, head);
    group.position.copy(foot).y += ABOVE[key];
    group.visible = false;
    scene.add(group);
    return [key, { group, skin, el: box.querySelector(`[data-wind="${key}"]`) }];
  }));

  const controls = new T.OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: false, minPolarAngle: 0.5, maxPolarAngle: 1.45, rotateSpeed: 0.6 });
  canvas.style.touchAction = "pan-y"; // a finger moving up or down still scrolls the page
  outline.push(arrows.open.group.position.clone().add(new T.Vector3(0, 130, 0))); // the arrow must fit in the view too
  const middle = new T.Vector3((box3.x0 + box3.x1) / 2, box3.y0 + (box3.y1 - box3.y0) * 0.42, (box3.z0 + box3.z1) / 2);
  let zoom = 1, turned = false;
  controls.addEventListener("start", () => { turned = true; });

  /** Fits the mountain into the part of the box that the labels leave free, seen from the present side. */
  function frame() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const narrow = w < 600, left = box.querySelector(".bands").offsetWidth + (narrow ? 14 : 40), top = narrow ? 32 : 16;
    const room = { w: w - left - (narrow ? 4 : 20), h: h - top - 12 };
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
    camera.updateMatrixWorld();
    if (!turned && zoom === 1) align();
    draw();
  }
  function look(change) {
    if (change === "home") {
      zoom = 1;
      turned = false;
      camera.position.copy(middle).add(new T.Vector3(...MAP_VIEW));
      controls.target.copy(middle);
    } else zoom = Math.min(3, Math.max(0.7, zoom * change));
    frame();
  }

  /** Moves the boxes so that their lines run about level in the first view. They hang from below, so a folded one opens upward. */
  function align() {
    const column = box.querySelector(".bands"), H = box.clientHeight, tall = column.offsetHeight, fold = column.querySelector(".fold");
    const shown = spots.map((s, n) => ({ s, el: labels[n] })).filter(({ el }) => el.offsetParent && !el.closest(".fold"));
    const mid = shown.map(({ s, el }) => H - screen(s)[1] - (tall - el.offsetTop - el.offsetHeight / 2));
    const spare = fold?.hidden ? labels[0].offsetHeight + 8 : 0; // room for the folded one
    column.style.bottom = `${Math.round(Math.max(0, Math.min(H - tall - spare, mid.reduce((a, b) => a + b, 0) / mid.length)))}px`;
  }

  /* Drawing, only while the mountain is on the screen. */
  const leaders = box.querySelector(".leaders"), labels = resort.bands.map((_, n) => box.querySelector(`.bands [data-band="${n}"]`));
  const tags = { snow: { el: box.querySelector(".tag-snow"), points: [], m: null }, zero: { el: box.querySelector(".tag-zero"), points: [], m: null } };
  const p = new T.Vector3();
  const screen = (v) => { p.copy(v).project(camera); return [((p.x + 1) / 2) * box.clientWidth, ((1 - p.y) / 2) * box.clientHeight]; };
  let queued = false, seen = true;
  const draw = () => { if (!queued && seen) { queued = true; requestAnimationFrame(render); } };

  function render() {
    queued = false;
    const az = controls.getAzimuthalAngle() - 0.8; // the light follows the view, so no side goes black
    sun.position.set(Math.sin(az) * 3000, 2400, Math.cos(az) * 3000);
    renderer.render(scene, camera);
    place2d();
  }

  /** Puts labels, leader lines and tags where the model is now. */
  function place2d() {
    const H = box.clientHeight, column = box.querySelector(".bands"), x = column.offsetLeft + column.offsetWidth;
    // The boxes stay where they are, and only the lines follow the model.
    const pins = spots.map((s, n) => ({ n, shown: labels[n].offsetParent, dot: screen(s), y: column.offsetTop + labels[n].offsetTop + labels[n].offsetHeight / 2, on: labels[n].getAttribute("aria-pressed") === "true" ? "on" : "" }))
      .filter((pin) => pin.shown) // a folded altitude has no line
      .sort((a, b) => a.on.length - b.on.length); // the chosen one on top
    const blown = Object.values(arrows).filter((a) => a.group.visible);
    leaders.innerHTML = blown.slice(0, 1).map((a) => { const [ax, ay] = screen(a.group.position), [bx, by] = screen(foot); return `<path class="stem" d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}"/>`; }).join("")
      + pins.map(({ dot: [dx, dy], y, on }) => {
        const d = `M${x} ${y.toFixed(1)}h14L${dx.toFixed(1)} ${dy.toFixed(1)}`;
        return `<path class="rim" d="${d}"/><path class="${on}" d="${d}"/><circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${on ? 7 : 5}"/>`;
      }).join("");
    const right = box.clientWidth;
    for (const a of blown) {
      const [ax, ay] = screen(a.group.position), w = a.el.offsetWidth, h = a.el.offsetHeight;
      const tip = screen(a.group.position.clone().add(new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(330)));
      const beside = tip[0] - ax, room = right - (ay < 215 ? 50 : 0); // the buttons are in the upper corner
      const fits = ax + beside + w <= room; // otherwise the label goes above its arrow
      const tx = fits ? ax + beside : Math.min(room - w, ax - w / 2), ty = fits ? ay - h / 2 : ay - h - 10;
      a.el.style.transform = `translate(${tx.toFixed(1)}px, ${Math.max(0, Math.min(H - h, ty)).toFixed(1)}px)`;
    }

    const put = [];
    for (const tag of [tags.zero, tags.snow]) {
      if (tag.m == null) continue;
      let best = null;
      for (const q of tag.points) { const s = screen(q); if (!best || s[0] > best[0]) best = s; }
      const w = tag.el.offsetWidth, h = tag.el.offsetHeight;
      best ??= [right - w - 8, tag.m * up > box3.y1 ? h : H - h]; // the line is above or below the mountain
      put.push({ el: tag.el, x: Math.min(right - w, best[0] + 8), y: Math.min(H - h, Math.max(0, best[1] - h / 2)), h });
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
        skin.color.set(windColor(w.wind));
      }
      place2d(); // the labels are new, and drawing can take a moment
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
