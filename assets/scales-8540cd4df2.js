// Colors for temperature and wind. All are light enough for dark text, in both themes.
import { t } from "./lang-7834c5b664.js";
const mixHex = (a, b, f) => "#" + [1, 3, 5].map((i) => {
  const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
  return Math.round(x + (y - x) * f).toString(16).padStart(2, "0");
}).join("");
const ramp = (stops) => (v) => {
  if (v == null) return "transparent";
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [a, from] = stops[i - 1], [b, to] = stops[i];
    if (v <= b) return mixHex(from, to, (v - a) / (b - a));
  }
  return stops.at(-1)[1];
};

/** Blue below freezing, gray at 0 °C, yellow to red above. */
export const tempColor = ramp([[-20, "#b79cf0"], [-12, "#86a8f7"], [-5, "#8fd0f7"], [0, "#e4e8ec"], [4, "#f7e08a"], [10, "#f9b566"], [20, "#f58a6c"]]);
/** Calm to strong, in km/h. The last color starts at 54 (15 m/s), where chairlifts commonly begin to run with caution and some lifts close. */
export const windColor = ramp([[0, "#dfe5e3"], [10, "#c2e8cf"], [20, "#f5e58a"], [30, "#f9b566"], [41, "#f5866c"], [54, "#e07fc9"]]);
/** The same scales in full colors. The tables lay them thinly over the page's own background, so they read well in the dark and in the light. */
export const tempInk = ramp([[-18, "#796af9"], [-12, "#4f7cff"], [-5, "#23a6f5"], [0, "#9aa6b2"], [4, "#d5b938"]]);
export const windInk = ramp([[0, "#8fa39c"], [10, "#2fb56a"], [20, "#e6c200"], [30, "#ff8a1f"], [41, "#f2452e"], [54, "#d633b5"]]);
export const UV = [[3, t("Low|UV"), "#8fcf8a"], [6, t("Moderate|UV"), "#f5dc6a"], [8, t("High|UV"), "#f9b05c"], [11, t("Very high|UV"), "#f27b68"], [99, t("Extreme|UV"), "#c58bea"]];

