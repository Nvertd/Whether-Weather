// Which spots the mountains around the resort keep in the shade. The ground here has its true height and reaches far
// beyond the 3D model, which is taller than real and cut off at the edge of the slopes.
// Angles are in degrees, azimuth 0 is north and 90 is east. x points east and z south, in metres, like the model.
const RAD = Math.PI / 180;
const FALL = (1 - 0.13) / 2 / 6371000; // the earth's curve, less the usual bending of light
const DISC = 0.53; // the width of the sun and of the moon

/** Reads a ground file: grids of heights in decimetres, the finest first. Returns light(x, z, azimuth, height), from 0 in the shade to 1 in the light. */
export function readGround(json) {
  let top = 0;
  const grids = json.grids.map((g) => {
    const text = atob(g.data), bytes = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    const h = new Uint16Array(bytes.buffer);
    for (const v of h) top = Math.max(top, v / 10);
    return { ...g, h };
  });
  /** Altitude from the finest grid that has the spot, or NaN beyond all of them. */
  function altitude(x, z) {
    for (const g of grids) {
      const c = (x - g.x0) / g.step, r = (z - g.z0) / g.step;
      if (c < 0 || r < 0 || c >= g.nx - 1 || r >= g.nz - 1) continue;
      const j = c | 0, i = r | 0, u = c - j, v = r - i, k = i * g.nx + j, h = g.h;
      return ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + g.nx] * (1 - u) + h[k + g.nx + 1] * u) * v) / 10;
    }
    return NaN;
  }
  /** How much of the disc shows over the skyline. `height` is the one that is seen, with the lift by the air. */
  function light(x, z, azimuth, height) {
    const dx = Math.sin(azimuth * RAD), dz = -Math.cos(azimuth * RAD), eye = altitude(x, z) + 2;
    const low = Math.tan((height - DISC / 2) * RAD), high = Math.tan((height + DISC / 2) * RAD);
    let skyline = -Infinity;
    for (let d = 45; ; d += Math.max(25, d * 0.02)) {
      if (eye + (low + FALL * d) * d > top && low > 0) break; // over every mountain from here on
      const h = altitude(x + dx * d, z + dz * d);
      if (Number.isNaN(h)) break;
      skyline = Math.max(skyline, (h - eye) / d - FALL * d);
      if (skyline >= high) return 0;
    }
    return Math.min(1, Math.max(0, (height - Math.atan(skyline) / RAD) / DISC + 0.5));
  }
  return { altitude, light };
}
