// Line icons on a 24 grid. The classes s, r, y and m take the colors of snow, rain, the sun and the moon, and f fills a shape.
import { t } from "./lang-646ac6fa7b.js";

const CLOUD = '<path d="M7 15a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17 6.600 4.200 4.200 0 0 1 17.500 15"/>';
// What falls is the main thing in the icons of rain and snow, under a small cloud.
const SMALL = '<path d="M8.200 10.200a3.300 3.300 0 0 1-.3-6.600A4.400 4.400 0 0 1 16 3.400a3.450 3.450 0 0 1 .3 6.800"/>';
const flake = (x, y) => `<path class="s" d="M${x - 3.2} ${y - 1.9}l6.400 3.800M${x + 3.2} ${y - 1.9}l-6.400 3.800M${x} ${y - 3.7}v7.400"/>`;
const drop = (x, y) => `<path class="r" stroke-width="2.400" d="M${x + 1.2} ${y - 3.4}l-2.400 6.800"/>`;
const SUN = '<circle class="y yf" cx="12" cy="12" r="4"/><path class="y" d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>';
const MOON = '<path class="m" d="M19 14.500A8 8 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>';

const ART = {
  sun: SUN, moon: MOON,
  partly: '<path class="y" d="M8 3v1.500M2.500 8.500H4M4.100 4.600l1 1M11.900 4.600l-1 1"/><path class="y" d="M4.800 10.500A3.500 3.500 0 1 1 11.400 8"/><path d="M8.500 19a3.500 3.500 0 0 1-.2-7 4.800 4.800 0 0 1 9.200-.2A3.700 3.700 0 0 1 18 19z"/>',
  partlynight: '<path class="m" d="M10.500 5.500A4 4 0 0 1 6 3a5 5 0 0 0-2 7.500"/><path d="M8.500 19a3.500 3.500 0 0 1-.2-7 4.800 4.800 0 0 1 9.200-.2A3.700 3.700 0 0 1 18 19z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17 9.600a4.200 4.200 0 0 1 .5 8.400z"/>',
  fog: '<path d="M7 13a4 4 0 0 1 0-7.500A5.500 5.500 0 0 1 17 6a3.600 3.600 0 0 1 1 7M4 17h16M7 20.500h10"/>',
  thunder: `${CLOUD}<path class="y" d="M12.500 11.500L9.500 16.500h4l-2 4.500"/>`,
  snow: `${SMALL}${flake(6.8, 18)}${flake(17.2, 18)}`,
  rain: `${SMALL}${drop(6.2, 18)}${drop(12, 18)}${drop(17.8, 18)}`,
  mix: `${SMALL}${flake(6.8, 18)}${drop(17, 18)}`,
  drop: '<path d="M12 3.500c3.500 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-10.500z"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5.500 5 11.500 0 17M12 3.500c-5 5.500-5 11.500 0 17"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.300-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.300 4L20 15M20 20v-5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>',
  history: '<path d="M3.500 12a8.500 8.500 0 1 0 2.800-6.300L3.500 8.200M3.500 3.500v4.700h4.700M12 7.500V12l3 2"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.12-1.3l2-1.55-2-3.46-2.35.95a7 7 0 0 0-2.25-1.3L13.900 3h-3.800l-.38 2.340a7 7 0 0 0-2.250 1.300l-2.350-.950-2 3.460 2 1.550a7 7 0 0 0 0 2.600l-2 1.550 2 3.460 2.350-.950a7 7 0 0 0 2.250 1.300L10.100 21h3.800l.380-2.340a7 7 0 0 0 2.250-1.300l2.350.950 2-3.460-2-1.550A7 7 0 0 0 19 12z"/>',
  wind: '<path d="M3 9h11a2.8 2.8 0 1 0-2.700-3.600M3 13.500h15a2.800 2.800 0 1 1-2.700 3.600M3 18h7"/>',
  pin: '<path class="in" d="M9 3.500h6l-.600 6.200 3.100 3.800H6.500l3.100-3.800z"/><path d="M12 13.500V21"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  // A cabin with windows and a door, a chair from the side, and a moving carpet with a rider. No cables, so that they differ at a small size.
  gondola: '<path d="M12 2v3.500"/><rect x="3" y="5.500" width="18" height="16" rx="4.500"/><path class="f" d="M3 14h18v3a4.500 4.500 0 0 1-4.500 4.500h-9A4.500 4.500 0 0 1 3 17z"/><path d="M12 5.500V14"/>',
  person: '<circle cx="12" cy="6.500" r="4"/><path d="M4.500 21.500c0-5.500 3-8.500 7.500-8.500s7.500 3 7.500 8.500z"/>',
  reset: '<path d="M4 4v5h5M4.500 9a8 8 0 1 1-.300 5.500"/>',
  tune: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>',
  lift: '<path d="M8 2v5" /><path stroke-width="3.200" d="M6.500 7.500l1.500 8.500h9.500"/><path d="M17.500 16l1 5.500h3M7.500 9.500h8.500l1.500 6"/>',
  carpet: '<path d="M3.500 21.500L21 13.500"/><path stroke-width="3.200" d="M3 17.500L20 9.700"/><circle class="f" cx="9" cy="4" r="1.800"/><path d="M9.300 7.500l.7 5.500M9.500 9l3.500 1"/>',
  camera: '<rect x="2.500" y="7" width="13" height="10.500" rx="2.500"/><path d="M15.500 11l6-3v8.500l-6-3"/>',
  satellite: '<path d="M9.500 10.500l4 4M8 12l3.500-3.500L15.500 12.500 12 16zM5.500 3.500l4.500 4.500-3 3L2.500 6.500zM17 14l4.500 4.500-3 3L14 17z"/><path d="M4 15a5.500 5.500 0 0 0 5 5M17 4a6 6 0 0 1 3.500 3.500"/>',
  tempmin: '<path d="M4.500 13.500V5.500a2.500 2.500 0 0 1 5 0v8a4.500 4.500 0 1 1-5 0z"/><path d="M7 13v4"/><path class="cold" d="M14 7h8.500"/>',
  tempmax: '<path d="M4.500 13.500V5.500a2.500 2.500 0 0 1 5 0v8a4.500 4.500 0 1 1-5 0z"/><path d="M7 8v9"/><path class="warm" d="M14 7h8.500M18.250 2.750v8.500"/>',
  temp: '<path d="M9.500 13.500V5.500a2.500 2.500 0 0 1 5 0v8a4.500 4.500 0 1 1-5 0z"/><path d="M12 9v8"/>',
  body: '<circle cx="12" cy="6" r="3.500"/><path d="M5.500 21c0-6 2.500-9 6.500-9s6.500 3 6.500 9"/>',
  water: '<path class="r" d="M12 3.500c3.500 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-10.500z"/>',
  eye: '<path d="M2.500 12c5-7.500 14-7.500 19 0-5 7.500-14 7.500-19 0z"/><circle cx="12" cy="12" r="2.800"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.500l3.500 2"/>',
  halfpeak: '<path class="f" d="M2.500 20L9.500 6l3 5.600V20z"/><path class="rest" d="M12.500 11.600l1 1.900 2-3L21.500 20h-9z"/><path d="M2.500 20L9.500 6l4 7.500 2-3L21.500 20z"/>',
  peak: '<path d="M2.500 20L9.500 6l4 7.500 2-3L21.500 20z"/><path class="s" d="M6.500 12.500l3 2 3-2.500"/>',
  gust: '<path d="M2.500 9h9.500a2.800 2.800 0 1 0-2.700-3.600M2.500 15h12.500a2.800 2.800 0 1 1-2.700 3.600M17 6l4.500 4M17.500 11l4 3.500"/>',
  levels: '<path d="M2.500 21L10 4.500l4 7.500 2-3 5.500 12"/><path class="r" d="M3.500 11.500H21"/><path class="w" d="M2 16.500h20"/>',
  expand: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  shrink: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>',
  play: '<circle cx="12" cy="12" r="9.500"/><path class="f" d="M10 8l6.500 4-6.500 4z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  link: '<path d="M10 13.500a4 4 0 0 0 5.700.3l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200M14 10.500a4 4 0 0 0-5.700-.3l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  arrow: '<path d="M12 20V4M6 10l6-6 6 6"/>',
};
export const icon = (name, cls = "", style = "") =>
  `<svg class="icon ${cls}"${style ? ` style="${style}"` : ""} viewBox="0 0 24 24" aria-hidden="true">${ART[name]}</svg>`;

/** Fills a place on the page whose source this resort doesn't have. `what` names it where no heading does. */
export const notHere = (art, what = "") => `<div class="nothere">${icon(art, "big")}${what && `<b>${what}</b>`}<span>${t("Unavailable for now")}</span></div>`;

/** Icon and words for the sky, or for what is falling from it. */
export function sky(phase, code, day = true) {
  if (phase) {
    return {
      snow: ["snow", t("Snow")], rain: ["rain", t("Rain")], mix: ["mix", t("Slush")],
      "snow-rain": ["mix", t("Snow, then rain")], "rain-snow": ["mix", t("Rain, then snow")],
    }[phase];
  }
  if (code >= 95) return ["thunder", t("Thunder")];
  if (code === 45 || code === 48) return ["fog", t("Fog")];
  if (code === 0 || code === 1) return [day ? "sun" : "moon", code ? t("Mostly clear") : t("Clear")];
  if (code === 2) return [day ? "partly" : "partlynight", t("Partly cloudy")];
  return ["cloud", t("Cloudy")];
}
