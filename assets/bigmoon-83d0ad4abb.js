// The large moon in the note of the sun and moon circle. Its colors and slopes are NASA's (tools/moon.py), and the light
// falls on them from where the sun is, so craters throw their shapes along the edge of the lit part. North is up.
const SIDE = 400, SLOPE = 0.07; // dots across, and how strongly a slope turns away from the light
let parts;
/** The colors and the slopes of the near side, loaded when a moon is first asked for. */
const read = () => parts ??= new Promise((done, fail) => {
  const image = new Image();
  image.onload = () => {
    const c = Object.assign(document.createElement("canvas"), { width: 2 * SIDE, height: SIDE }).getContext("2d", { willReadFrequently: true });
    c.drawImage(image, 0, 0);
    done([c.getImageData(0, 0, SIDE, SIDE).data, c.getImageData(SIDE, 0, SIDE, SIDE).data]);
  };
  image.onerror = () => { parts = null; fail(new Error("The picture of the moon didn’t load")); };
  image.src = "assets/moon-aeb1980359.webp";
});

/** Draws the moon as it is at this phase: 0 is new, 0.25 the first quarter, 0.5 full. */
export async function drawMoon(canvas, phase) {
  const [color, slope] = await read(), R = SIDE / 2 - 1, out = new ImageData(SIDE, SIDE);
  const sx = Math.sin(2 * Math.PI * phase), sz = -Math.cos(2 * Math.PI * phase); // toward the sun: x to the right, z to the viewer
  for (let i = 0; i < SIDE * SIDE; i++) {
    const u = ((i % SIDE) - SIDE / 2 + 0.5) / R, v = (SIDE / 2 - 0.5 - Math.floor(i / SIDE)) / R, r = Math.hypot(u, v);
    if (r > 1.01) continue;
    const w = Math.sqrt(Math.max(0, 1 - r * r)), flat = Math.sqrt(Math.max(1e-4, 1 - v * v)), p = i * 4;
    const east = SLOPE * (slope[p] - 128) / 12, north = SLOPE * (slope[p + 1] - 128) / 12;
    const x = u - (east * w - north * v * u) / flat, y = v - north * flat, z = w + (east * u + north * v * w) / flat;
    const edge = Math.min(1, Math.max(0, (u * sx + w * sz) * 12 + 0.5)); // beyond this the ground itself is in the way
    const light = edge * Math.max(0, x * sx + z * sz) / Math.hypot(x, y, z);
    const lit = 2.5 * (light / (light + Math.max(0.05, w) + 0.1)) ** 0.9; // dust shines back evenly, so a full moon looks flat
    for (let k = 0; k < 3; k++) out.data[p + k] = color[p + k] * (lit + [0.05, 0.06, 0.09][k]); // and a little light from the earth
    out.data[p + 3] = 255 * Math.min(1, Math.max(0, (1 - r) * R + 0.5));
  }
  canvas.width = canvas.height = SIDE;
  canvas.getContext("2d").putImageData(out, 0, 0);
}
