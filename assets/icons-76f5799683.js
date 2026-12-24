// Line icons on a 24 grid. The classes s and r take the snow and rain colors.
const CLOUD = '<path d="M7 15a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17 6.600 4.200 4.200 0 0 1 17.500 15"/>';
const flake = (x, y) => `<path class="s" d="M${x - 1.6} ${y - 1}l3.200 2M${x + 1.6} ${y - 1}l-3.200 2M${x} ${y - 1.9}v3.800"/>`;
const drop = (x, y) => `<path class="r" d="M${x + 0.7} ${y - 2}l-1.400 4"/>`;
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/>';
const MOON = '<path d="M19 14.500A8 8 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>';

const ART = {
  sun: SUN, moon: MOON,
  partly: '<path d="M8 3v1.500M2.500 8.500H4M4.100 4.600l1 1M11.900 4.600l-1 1"/><path d="M4.800 10.500A3.500 3.500 0 1 1 11.400 8"/><path d="M8.500 19a3.500 3.500 0 0 1-.2-7 4.800 4.800 0 0 1 9.200-.2A3.700 3.700 0 0 1 18 19z"/>',
  partlynight: '<path d="M10.500 5.500A4 4 0 0 1 6 3a5 5 0 0 0-2 7.500"/><path d="M8.500 19a3.500 3.500 0 0 1-.2-7 4.800 4.800 0 0 1 9.200-.2A3.700 3.700 0 0 1 18 19z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.4-8A5.500 5.500 0 0 1 17 9.600a4.200 4.200 0 0 1 .5 8.400z"/>',
  fog: '<path d="M7 13a4 4 0 0 1 0-7.500A5.500 5.500 0 0 1 17 6a3.600 3.600 0 0 1 1 7M4 17h16M7 20.500h10"/>',
  thunder: `${CLOUD}<path d="M12.500 11.500L9.500 16.500h4l-2 4.500"/>`,
  snow: `${CLOUD}${flake(8, 19.5)}${flake(15.5, 19.5)}`,
  rain: `${CLOUD}${drop(8, 19)}${drop(12, 20)}${drop(16, 19)}`,
  mix: `${CLOUD}${flake(8, 19.5)}${drop(15.5, 19.5)}`,
  drop: '<path d="M12 3.500c3.500 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-10.500z"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5.500 5 11.500 0 17M12 3.500c-5 5.500-5 11.500 0 17"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.300-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.300 4L20 15M20 20v-5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.1"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.12-1.3l2-1.55-2-3.46-2.35.95a7 7 0 0 0-2.25-1.3L13.900 3h-3.800l-.38 2.340a7 7 0 0 0-2.250 1.300l-2.350-.950-2 3.460 2 1.550a7 7 0 0 0 0 2.600l-2 1.550 2 3.460 2.350-.950a7 7 0 0 0 2.250 1.300L10.100 21h3.800l.380-2.340a7 7 0 0 0 2.250-1.300l2.350.950 2-3.460-2-1.550A7 7 0 0 0 19 12z"/>',
  wind: '<path d="M3 9h11a2.8 2.8 0 1 0-2.700-3.600M3 13.500h15a2.800 2.800 0 1 1-2.700 3.600M3 18h7"/>',
  sunmoon: '<circle cx="8.500" cy="9" r="3"/><path d="M8.500 2.500v1.200M2 9h1.200M3.900 4.400l.9.9M13.100 4.400l-.9.9M4.800 12.700l-.9.9"/><path d="M21.500 17a5.500 5.500 0 0 1-7-6.500 5.500 5.500 0 1 0 7 6.500z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  home: '<path d="M3 19L10 6l4 7 2-3 5 9z"/>',
  gondola: '<path d="M3 5.500L21 2.500M12 4v4"/><rect x="4.500" y="8" width="15" height="12.500" rx="3.500"/><path d="M4.500 14.500h15M12 8v6.500"/>',
  person: '<circle cx="12" cy="6.500" r="4"/><path d="M4.500 21.500c0-5.500 3-8.500 7.500-8.500s7.500 3 7.500 8.500z"/>',
  tune: '<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>',
  lift: '<path d="M3 6.500L21 3M12 5v5M6.500 10v6.500a2 2 0 0 0 2 2H17M6.500 13.500H16M16 10v8.500M8 10h9"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  arrow: '<path d="M12 20V4M6 10l6-6 6 6"/>',
};
export const icon = (name, cls = "", style = "") =>
  `<svg class="icon ${cls}"${style ? ` style="${style}"` : ""} viewBox="0 0 24 24" aria-hidden="true">${ART[name]}</svg>`;

/** Icon and words for the sky, or for what is falling from it. */
export function sky(phase, code, day = true) {
  if (phase) {
    return {
      snow: ["snow", "Snow"], rain: ["rain", "Rain"], mix: ["mix", "Slush"],
      "snow-rain": ["mix", "Snow, then rain"], "rain-snow": ["mix", "Rain, then snow"],
    }[phase];
  }
  if (code >= 95) return ["thunder", "Thunder"];
  if (code === 45 || code === 48) return ["fog", "Fog"];
  if (code === 0 || code === 1) return [day ? "sun" : "moon", code ? "Mostly clear" : "Clear"];
  if (code === 2) return [day ? "partly" : "partlynight", "Partly cloudy"];
  return ["cloud", "Cloudy"];
}
