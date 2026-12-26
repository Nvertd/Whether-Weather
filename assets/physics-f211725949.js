// Rain or snow, how deep, and what the surface is like. No DOM and no network here.
import { t } from "./lang-646ac6fa7b.js";

const vapour = (t) => 6.112 * Math.exp((17.62 * t) / (243.12 + t)); // hPa, over water

/** Wet-bulb temperature in °C, from the psychrometric equation at this elevation. */
export function wetBulb(t, rh, metres) {
  const pressure = 1013.25 * (1 - 2.25577e-5 * metres) ** 5.25588;
  const e = (vapour(t) * Math.min(100, Math.max(1, rh))) / 100;
  let low = t - 40, high = t;
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2;
    if (vapour(mid) - 0.000665 * pressure * (t - mid) > e) high = mid; else low = mid;
  }
  return (low + high) / 2;
}

/** Dew point in °C, from the temperature and the relative humidity. */
export function dewPoint(t, rh) {
  const x = Math.log(Math.min(100, Math.max(1, rh)) / 100) + (17.62 * t) / (243.12 + t);
  return (243.12 * x) / (17.62 - x);
}

/** Share of the precipitation that falls as snow, 0 to 1 (Wang et al. 2019). Half and half at a wet bulb of +0.8 °C. */
export const snowShare = (tw) => 1 / (1 + 6.99e-5 * Math.exp(2 * (tw + 3.97)));
export const HALF_SNOW_TW = Math.log(1 / 6.99e-5) / 2 - 3.97;

/** Density of new snow in kg/m³ (Hedstrom and Pomeroy 1998). Colder snow is lighter. */
export const newSnowDensity = (t) => Math.min(200, 67.92 + 51.25 * Math.exp(t / 2.59));

/** "snow", "mix", "rain", or null when it is dry. Both amounts are mm of water. */
export function phaseOf(snowMm, rainMm, least = 0.1) {
  const total = snowMm + rainMm;
  if (total < least) return null;
  const share = snowMm / total;
  return share >= 0.85 ? "snow" : share <= 0.15 ? "rain" : "mix";
}

/** The highest elevation in metres where values at known elevations (lowest first) fall below `limit`. */
export function crossing(metres, values, limit) {
  const LAPSE = 0.006; // °C per metre, outside the known range
  const n = metres.length - 1;
  if (values.some((v) => v == null)) return null;
  if (values[n] > limit) return metres[n] + (values[n] - limit) / LAPSE;
  for (let i = n - 1; i >= 0; i--) {
    if (values[i] > limit) {
      const f = (limit - values[i]) / (values[i + 1] - values[i]);
      return metres[i] + f * (metres[i + 1] - metres[i]);
    }
  }
  return Math.max(0, metres[0] - (limit - values[0]) / LAPSE);
}
/** Where rain turns to snow, from wet bulbs. */
export const snowLine = (metres, wetBulbs) => crossing(metres, wetBulbs, HALF_SNOW_TW);
/** Where the air is 0 °C, from air temperatures. */
export const zeroLine = (metres, temps) => crossing(metres, temps, 0);

/** Splits one hour's precipitation (mm) at a temperature, humidity and elevation. */
export function splitHour(temp, rh, mm, metres) {
  const tw = wetBulb(temp, rh, metres);
  const snowMm = mm * snowShare(tw);
  return { tw, snowMm, rainMm: mm - snowMm, snowCm: (snowMm / newSnowDensity(temp)) * 100 };
}

const MELT_PER_HOUR = 4 / 24; // mm of water per hour for each °C above zero
const SETTLE = 0.01;          // per hour

/**
 * Snow on the ground, hour by hour. Each hour needs { temp, snowMm, rainMm }.
 * Adds new snow, melts by degree-hours and rain, and lets the pack settle.
 * Returns depths in cm. An hour without data gives null and leaves the pack as it was.
 */
export function snowpack(hours) {
  let water = 0, density = 100;
  return hours.map(({ temp, snowMm, rainMm }) => {
    if (temp == null || snowMm == null) return null;
    const fresh = newSnowDensity(temp);
    if (snowMm > 0) {
      const depth = water / density + snowMm / fresh;
      water += snowMm;
      density = water / depth;
    }
    const warm = Math.max(0, temp);
    water -= warm * MELT_PER_HOUR + 0.0125 * rainMm * warm;
    if (water <= 0.05) { water = 0; density = 100; return 0; }
    const limit = warm > 0 || rainMm > 0.2 ? 450 : 300;
    if (density < limit) density += (limit - density) * (1 - Math.exp(-SETTLE));
    return (water / density) * 100;
  });
}

const sum = (list, key) => list.reduce((total, h) => total + (h[key] ?? 0), 0);

/**
 * What the surface is probably like at hour `i`, with the reason in words: `why`, where # stands for `cm`.
 * Looks back a week for the last thaw or rain on the snow, and at what fell since. `thin` is set when little lies on the ground.
 * The words also show for hours ahead, so they don't say "now".
 */
export function surface(hours, depths, i) {
  const depth = depths[i];
  if (depth == null) return null;
  if (depth < 1) return { key: "bare", label: t("Bare ground"), why: t("No natural snow left, by this estimate.") };

  const from = Math.max(0, i - 167), week = hours.slice(from, i + 1), now = hours[i];
  const lay = (j) => (depths[from + j - 1] ?? 0) >= 1; // a warm hour before the snow came changes nothing
  let thaw = -1;
  for (let j = week.length - 1; j >= 0; j--) if ((week[j].temp > 1 || week[j].rainMm >= 0.3) && lay(j)) { thaw = j; break; }
  const since = week.slice(thaw + 1), sinceThaw = sum(since, "snowCm"), froze = since.some((h) => h.temp != null && h.temp < -1);
  const fresh = since.slice(-48), new48 = sum(fresh, "snowCm"); // only what has not thawed
  const cold = fresh.every((h) => h.temp == null || h.temp <= -2);
  const windy = week.slice(-24).filter((h) => h.wind >= 35).length >= 4;

  let out;
  if (sum(week.slice(-6), "rainMm") >= 1) out = { key: "wet", label: t("Wet snow"), why: t("Rain in the past 6 hours made it wet and heavy.") };
  else if (now.temp > 0.5) out = { key: "wet", label: t("Soft, wet snow"), why: t("The air is above freezing, so the top is melting.") };
  else if (thaw >= 0 && sinceThaw < 5) out = froze
    ? { key: "icy", label: t("Hard or icy"), cm: sinceThaw, why: sinceThaw >= 0.1 ? t("The snow got wet in the past week, then froze. Only # of new snow on top.") : t("The snow got wet in the past week, then froze. No new snow on top.") }
    : { key: "damp", label: t("Damp snow"), why: t("The snow got wet in the past week and has not frozen hard since.") };
  else if (thaw >= 0 && sinceThaw < 15) out = froze
    ? { key: "crust", label: t("New snow on a hard layer"), cm: sinceThaw, why: t("# of new snow on older snow that got wet, then froze.") }
    : { key: "damp", label: t("New snow on damp snow"), cm: sinceThaw, why: t("# of new snow on older snow that is still damp.") };
  else if (new48 >= 15 && windy) out = { key: "wind", label: t("Wind-blown new snow"), cm: new48, why: t("# in the past 48 hours. Strong wind probably moved it, so expect deep and bare spots.") };
  else if (new48 >= 15 && cold) out = { key: "powder", label: t("Powder"), cm: new48, why: t("# in the past 48 hours, kept light and dry by the cold.") };
  else if (new48 >= 15) out = { key: "soft", label: t("Deep new snow"), cm: new48, why: t("# in the past 48 hours, heavier than powder because it was close to freezing.") };
  else if (new48 >= 5) out = { key: "soft", label: t("Soft new snow"), cm: new48, why: t("# in the past 48 hours, and it has not thawed.") };
  else out = { key: "packed", label: t("Firm, dry snow"), why: t("Little new snow in the past 48 hours. The top has settled and not thawed.") };
  return depth < 20 ? { ...out, label: t("{surface}, thin cover", { surface: out.label }), thin: true } : out;
}
