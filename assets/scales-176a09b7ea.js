// Colors for temperature and wind. All are light enough for dark text, in both themes.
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
/** Calm to storm, in km/h. Lifts tend to have trouble from about 50 up. */
export const windColor = ramp([[0, "#dfe5e3"], [15, "#c2e8cf"], [30, "#f5e58a"], [45, "#f9b566"], [60, "#f5866c"], [80, "#e07fc9"]]);
/** The same scales in full colors. The tables lay them thinly over the page's own background, so they read well in the dark and in the light. */
export const tempInk = ramp([[-20, "#8b5cf6"], [-12, "#4f7cff"], [-5, "#23a6f5"], [0, "#9aa6b2"], [4, "#f2c010"], [10, "#ff8a1f"], [20, "#f2452e"]]);
export const windInk = ramp([[0, "#8fa39c"], [15, "#2fb56a"], [30, "#e6c200"], [45, "#ff8a1f"], [60, "#f2452e"], [80, "#d633b5"]]);
export const UV = [[3, "Low", "#8fcf8a"], [6, "Moderate", "#f5dc6a"], [8, "High", "#f9b05c"], [11, "Very high", "#f27b68"], [99, "Extreme", "#c58bea"]];

export const gradient = (color, from, to, steps = 8) =>
  `linear-gradient(to right, ${Array.from({ length: steps + 1 }, (_, i) => color(from + ((to - from) * i) / steps)).join(", ")})`;
