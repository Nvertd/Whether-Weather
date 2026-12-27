// The language of the page. The head of page.html chooses it before anything shows: the one picked in the settings, else the first of the device's
// languages that the page speaks, else English. To change it the page loads again, because everything here is worded once.
// The words that all resorts share are in js/words.js and the places in js/places.js. What only one resort has is in resorts/<id>/words.js.
import { WORDS } from "./words-8495949564.js";

export const LANGUAGES = { en: "English", ja: "日本語", zh: "繁體中文" };
export const CODES = { en: "en", ja: "ja", zh: "zh-Hant" }; // as the browser calls them
export const PLACE = { ja: 0, zh: 1 }; // where a language stands in the lists of words
const shown = typeof document === "undefined" ? "en" : document.documentElement.lang; // the tools and tests have no page
export const lang = Object.keys(CODES).find((key) => CODES[key] === shown) ?? "en";
const LOCALE = { ja: "ja-JP", zh: "zh-TW" }[lang];

/** An English text in a language. `|` and what follows only tell two meanings of one English text apart. `{name}` takes a value from `values`. */
export function wordsIn(to, text, values = {}) {
  const found = to === "en" ? null : WORDS[text]?.[PLACE[to]];
  if (found == null && to !== "en") console.warn(`Not translated: ${text}`);
  return (found ?? text.split("|")[0]).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
}
/** The same in the language of the page. */
export const t = (text, values) => wordsIn(lang, text, values);
/** Between two sentences: Japanese and Chinese have no space there. */
export const gap = lang === "en" ? " " : "";
/** A list like "a and b". */
export const both = (list) => list.filter(Boolean).join(t(" and "));

const formats = new Map();
/** A date in words, in the time zone of `options` or else the device's. English writes the day before the month. */
export function dateWords(date, options) {
  const key = JSON.stringify(options);
  if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat(LOCALE ?? "en-GB", options));
  return formats.get(key).format(date);
}
/** "Feb 21", for narrow places. */
export const shortDay = (day) => new Intl.DateTimeFormat(LOCALE ?? "en-US", { timeZone: "UTC", month: LOCALE ? "numeric" : "short", day: "numeric" }).format(new Date(`${day}T00:00Z`));
/** Uses a language from now on. The device's own needs no note, so the page goes on following the device. */
export function setLanguage(to) {
  try {
    if (to === window.deviceLanguage) localStorage.removeItem("weather:lang"); else localStorage.setItem("weather:lang", to);
  } catch { /* private window */ }
  location.reload();
}
