// Snow depth in the middle of Shiga Kogen: the Shiga Kogen Visitor Center at Hasuike reads it by hand every morning at 9:00 and publishes its records since 2021.
// The page of its records (LINK) loads them from ADDRESS, which any page may read. One answer holds all years, about 75 KB, and takes a few seconds, so only the last
// days are kept, for all resorts of the area together. A resort uses it with `snow: "hasuike"`.
import { localTime } from "./zones-0a0b4f3398.js";
import { store, getTwice } from "./net-f1c935bf72.js";

export const LINK = "https://visitor-center.shigakogen.gr.jp/topics/topics-5543.html/";
export const PLACE = { m: 1480 };
const ADDRESS = "https://script.google.com/macros/s/AKfycbzKh7-QTmeYfvNlHFbzvGQXvkDu0RSepdDf7UfI1A7NhyiFCZV3h-9c3Z0XWktqIJv2/exec?format=json";
const KEY = "hasuike:station", ZONE = "Asia/Tokyo", AT = "09:00";
const AGAIN = 3600e3; // ms: how often to look for this morning's reading while it isn't in
const OLD = 3; // days: an older reading tells nothing about now

const daysBefore = (day, n) => new Date(Date.parse(`${day}T00:00Z`) - n * 864e5).toISOString().slice(0, 10);

/** The last 8 days up to `today` that have a depth or new snow: [{ day, fell, depth }] in cm, oldest first. A row of the feed: day, weekday, weather, new snow, depth, temperature, highest, lowest. */
export function lastDays(feed, today) {
  const from = daysBefore(today, 7), number = (v) => (typeof v === "number" && v >= 0 ? v : null);
  return [...new Set([from, today].map((d) => d.slice(0, 4)))].flatMap((year) => (feed?.data?.[year] ?? []).map((row) => ({ day: `${year}-${row[0]}`, fell: number(row[3]), depth: number(row[4]) })))
    .filter(({ day, fell, depth }) => day >= from && day <= today && (fell ?? depth) != null).sort((a, b) => (a.day < b.day ? -1 : 1));
}

/** The latest depth in cm, with its time there and the new snow of the last 3 and 7 mornings. Those are null when a morning is missing. Null without a reading of the last days. */
export function latest(days, today) {
  const last = days.findLast((d) => d.depth != null);
  if (!last || last.day < daysBefore(today, OLD)) return null;
  const sum = (n) => { const list = days.filter((d) => d.day > daysBefore(last.day, n) && d.day <= last.day && d.fell != null); return list.length === n ? list.reduce((all, d) => all + d.fell, 0) : null; };
  return { time: `${last.day}T${AT}`, depth: last.depth, new3: sum(3), new7: sum(7) };
}

export async function snow() {
  const now = localTime(ZONE), today = now.slice(0, 10), saved = store.get(KEY);
  const due = now.slice(11) >= AT ? today : daysBefore(today, 1); // the newest morning there can be
  if (saved?.days && (saved.days.at(-1)?.day >= due || Date.now() - saved.at < AGAIN)) return latest(saved.days, today);
  try {
    const days = lastDays(await getTwice(ADDRESS), today);
    store.set(KEY, { at: Date.now(), days });
    return latest(days, today);
  } catch (error) {
    if (saved?.days) return latest(saved.days, today);
    throw error;
  }
}
