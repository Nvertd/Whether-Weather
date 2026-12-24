// Where the sun and the moon are, when the moon rises and sets, and its phase, from the low-precision formulas of the Astronomical Almanac.
// Times are good to a few minutes, on a flat horizon.
const RAD = Math.PI / 180, sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);

/** The moon's place along the sun's yearly path, in degrees. T is in centuries from 2000. */
const longitude = (T) => 218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + 0.66 * sin(235.7 + 890534.22 * T)
  + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T);

/** Turns a place on the sky map (right ascension and declination, as x, y, z) into degrees over the horizon and round from north by east. */
function overhead([x, y, z], days, [lat, lon]) {
  const turn = 280.4606 + 360.9856474 * days + lon - Math.atan2(y, x) / RAD; // how far it is past the south, from the sky's turn at this longitude
  const flat = Math.hypot(x, y), up = sin(lat) * z + cos(lat) * flat * cos(turn);
  const azimuth = Math.atan2(-flat * sin(turn), cos(lat) * z - sin(lat) * flat * cos(turn)) / RAD;
  return { height: Math.asin(up) / RAD, azimuth: (azimuth + 360) % 360 };
}
const daysOf = (ms) => ms / 864e5 - 10957.5; // from noon on 1 January 2000
/** How much the air lifts something at this true height, in degrees. */
const lift = (height) => (height < -2 ? 0 : 1.02 / Math.tan((height + 10.3 / (height + 5.11)) * RAD) / 60);

function moonCentre(ms, place) {
  const days = daysOf(ms), T = days / 36525, long = longitude(T);
  const wide = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
  const parallax = 0.9508 + 0.0518 * cos(135 + 477198.87 * T) + 0.0095 * cos(259.3 - 413335.36 * T) + 0.0078 * cos(235.7 + 890534.22 * T) + 0.0028 * cos(269.9 + 954397.74 * T);
  const tilt = 23.439 - 0.013 * T, x = cos(wide) * cos(long), y = cos(wide) * sin(long), z = sin(wide);
  return { ...overhead([x, y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)], days, place), parallax };
}
/** How far the moon's upper edge is above the horizon, in degrees. */
export function moonHeight(ms, place) {
  const { height, parallax } = moonCentre(ms, place);
  return height - (0.7275 * parallax - 0.5667); // parallax lowers the moon, refraction and its radius lift it
}
/** Where the middle of the moon is seen: { height, azimuth } in degrees, with azimuth 0 in the north and 90 in the east. */
export function moonAt(ms, place) {
  const { height, azimuth, parallax } = moonCentre(ms, place), seen = height - parallax * cos(height);
  return { height: seen + lift(seen), azimuth };
}

/** The sun's place along its yearly path, in degrees. */
function sunLongitude(days) {
  const g = 357.528 + 0.9856003 * days;
  return 280.46 + 0.9856474 * days + 1.915 * sin(g) + 0.02 * sin(2 * g);
}
/** Where the middle of the sun is seen, like moonAt. */
export function sunAt(ms, place) {
  const days = daysOf(ms), long = sunLongitude(days), tilt = 23.439 - 0.0000004 * days;
  const { height, azimuth } = overhead([cos(long), sin(long) * cos(tilt), sin(long) * sin(tilt)], days, place);
  return { height: height + lift(height), azimuth };
}
/** The way over the sky that `bodyAt` is on at this moment, or its next one: a list of places, 10 minutes apart. */
export function passage(bodyAt, ms, place) {
  const step = 10 * 60e3, up = (t) => bodyAt(t, place).height > 0;
  let from = ms;
  const last = ms + 36 * 36e5;
  if (up(ms)) while (up(from - step) && ms - from < 864e5) from -= step;
  else while (!up(from) && from < last) from += step;
  const path = [];
  for (let t = from; up(t) && t < from + 864e5; t += step) path.push(bodyAt(t, place));
  return path;
}

/** How far the moon is through its month: 0 is new, 0.25 the first quarter, 0.5 full, 0.75 the last quarter. */
export function moonPhase(ms) {
  const days = daysOf(ms);
  return ((((longitude(days / 36525) - sunLongitude(days)) / 360) % 1) + 1) % 1;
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
