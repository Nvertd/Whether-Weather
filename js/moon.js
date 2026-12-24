// When the moon rises and sets, and its phase, from the low-precision formulas of the Astronomical Almanac.
// Times are good to a few minutes, on a flat horizon.
const RAD = Math.PI / 180, sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);

/** The moon's place along the sun's yearly path, in degrees. T is in centuries from 2000. */
const longitude = (T) => 218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + 0.66 * sin(235.7 + 890534.22 * T)
  + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T);

/** How far the moon's upper edge is above the horizon, in degrees. */
export function moonHeight(ms, [lat, lon]) {
  const days = ms / 864e5 - 10957.5, T = days / 36525;
  const long = longitude(T);
  const wide = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
  const parallax = 0.9508 + 0.0518 * cos(135 + 477198.87 * T) + 0.0095 * cos(259.3 - 413335.36 * T) + 0.0078 * cos(235.7 + 890534.22 * T) + 0.0028 * cos(269.9 + 954397.74 * T);
  const tilt = 23.439 - 0.013 * T, x = cos(wide) * cos(long), y = cos(wide) * sin(long), z = sin(wide);
  const y2 = y * cos(tilt) - z * sin(tilt), z2 = y * sin(tilt) + z * cos(tilt);
  const right = Math.atan2(y2, x) / RAD, star = 280.4606 + 360.9856474 * days + lon; // the sky's turn at this longitude
  const height = Math.asin(sin(lat) * z2 + cos(lat) * Math.hypot(x, y2) * cos(star - right)) / RAD;
  return height - (0.7275 * parallax - 0.5667); // parallax lowers the moon, refraction and its radius lift it
}

/** How far the moon is through its month: 0 is new, 0.25 the first quarter, 0.5 full, 0.75 the last quarter. */
export function moonPhase(ms) {
  const days = ms / 864e5 - 10957.5, g = 357.528 + 0.9856003 * days;
  const sun = 280.46 + 0.9856474 * days + 1.915 * sin(g) + 0.02 * sin(2 * g);
  return ((((longitude(days / 36525) - sun) / 360) % 1) + 1) % 1;
}

/** Every rise and set between two moments: [{ at, up }], where `up` is true for a rise. */
export function moonEvents(from, to, place) {
  const events = [], step = 10 * 60e3;
  let before = moonHeight(from, place);
  for (let t = from + step; t <= to; t += step) {
    const after = moonHeight(t, place);
    if (before < 0 !== after < 0) {
      let a = t - step, b = t;
      while (b - a > 1000) { const m = (a + b) / 2; if (moonHeight(m, place) < 0 === before < 0) a = m; else b = m; }
      events.push({ at: b, up: after >= 0 });
    }
    before = after;
  }
  return events;
}
