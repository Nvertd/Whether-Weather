// The units the person picked. Everything is kept in °C, km/h, cm, mm, metres and hPa, and only turned into words here.
import { t } from "./lang-d6b02be5de.js";

export const CHOICES = {
  temp: { name: t("Temperature"), options: { c: "°C", f: "°F" } },
  wind: { name: t("Wind"), options: { kmh: "km/h", ms: "m/s", mph: "mph", kn: t("knots") } },
  snow: { name: t("Snow"), options: { cm: "cm", in: "in" } },
  rain: { name: t("Rain"), options: { mm: "mm", in: "in" } },
  height: { name: t("Altitude and distance"), options: { m: "m", ft: "ft" } },
  clock: { name: t("Time"), options: { h24: t("24-hour"), h12: t("12-hour") } },
};
const KEY = "weather:units";
export const units = Object.fromEntries(Object.entries(CHOICES).map(([key, c]) => [key, Object.keys(c.options)[0]]));
try {
  for (const [key, value] of Object.entries(JSON.parse(localStorage.getItem(KEY)) ?? {})) if (CHOICES[key]?.options[value]) units[key] = value;
} catch { /* no storage: the defaults stay */ }
export function setUnit(key, value) {
  if (!CHOICES[key]?.options[value]) return;
  units[key] = value;
  try { localStorage.setItem(KEY, JSON.stringify(units)); } catch { /* private window */ }
}
const dash = "–";
const minus = (n) => String(n).replace("-", "−");
export const unit = (key) => CHOICES[key].options[units[key]];

const degrees = (c) => (units.temp === "f" ? c * 1.8 + 32 : c);
export const deg = (c, digits = 0) => (c == null ? dash : `${minus(+degrees(c).toFixed(digits) || 0)}°`);

const PER_KMH = { kmh: 1, ms: 1 / 3.6, mph: 0.621371, kn: 0.539957 };
export const windNumber = (kmh) => Math.round(kmh * PER_KMH[units.wind]);

const FT = 3.28084;
const feet = () => units.height === "ft";
export const metres = (m) => `${Math.round(feet() ? m * FT : m).toLocaleString("en-US")} ${feet() ? "ft" : "m"}`;
/** An altitude that is only roughly known: to 50 m or 100 ft. */
export const roughNumber = (m) => (feet() ? Math.round((m * FT) / 100) * 100 : Math.round(m / 50) * 50);
export const roughly = (m) => `${roughNumber(m).toLocaleString("en-US")} ${feet() ? "ft" : "m"}`;
export function far(m) {
  if (feet()) return m >= 1609 ? `${(m / 1609.34).toFixed(m >= 16093 ? 0 : 1)} mi` : `${Math.round((m * FT) / 100) * 100} ft`;
  return m >= 10000 ? `${Math.round(m / 1000)} km` : m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 50) * 50} m`;
}

/** Visibility as a bare number, for a table that names the unit once. */
export const farUnit = () => (feet() ? "mi" : "km");
export function farNumber(m) {
  const v = m / (feet() ? 1609.34 : 1000);
  return v >= 9.95 ? String(Math.round(v)) : v >= 0.05 ? v.toFixed(1) : v.toFixed(2);
}

const amount = (v, name) => (v >= 9.95 ? `${Math.round(v)} ${name}` : v >= 0.95 ? `${+v.toFixed(1)} ${name}` : t("under {amount}", { amount: `1 ${name}` }));
const inches = (v, digits) => { const least = 10 ** -digits; return v < least ? t("under {amount}", { amount: `${least} in` }) : `${+v.toFixed(digits)} in`; };
export const snowAmount = (cm) => (cm < 0.05 ? `0 ${unit("snow")}` : units.snow === "in" ? inches(cm / 2.54, cm >= 25 ? 0 : 1) : amount(cm, "cm"));
export const rainAmount = (mm) => (mm < 0.05 ? `0 ${unit("rain")}` : units.rain === "in" ? inches(mm / 25.4, 2) : amount(mm, "mm"));
/** Numbers for the narrow columns of the hourly table. */
const short = (v) => (v < 9.95 ? v.toFixed(1) : String(Math.round(v)));
export const snowNumber = (cm) => (units.snow === "in" ? (cm / 2.54 < 0.095 ? (cm / 2.54).toFixed(2) : short(cm / 2.54)) : short(cm));
export const rainNumber = (mm) => (units.rain === "in" ? (mm / 25.4 < 0.005 ? "&lt;.01" : (mm / 25.4).toFixed(2)) : short(mm));
/** Snow on the ground in the chosen unit, as a number, and as words that don't claim more than the estimate knows. */
export const depthIn = (cm) => (cm == null ? null : units.snow === "in" ? cm / 2.54 : cm);
export const deep = (cm) => {
  if (cm == null) return dash;
  const v = depthIn(cm);
  return cm < 1 ? "0" : String(units.snow === "cm" && v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v)));
};

const twelve = (h) => `${h % 12 || 12}`;
/** "2026-12-24T17:05" or "17:05" as a time of day. */
export function clock(time) {
  const t = time.slice(-5), h = +t.slice(0, 2);
  return units.clock === "h12" ? `${twelve(h)}:${t.slice(3)} ${h < 12 ? "am" : "pm"}` : t;
}
/** Only the hour, short enough for a column. */
export function hourName(time) {
  const h = +time.slice(-5, -3);
  const part = time.slice(-2) === "00" ? "" : time.slice(-3); // some time zones are half an hour off
  return units.clock === "h12" ? `${twelve(h)}${part}${h < 12 ? "am" : "pm"}` : time.slice(-5, -3) + part;
}
