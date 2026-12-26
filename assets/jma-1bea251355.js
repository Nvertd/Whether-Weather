// Readings of a station of the Japan Meteorological Agency (AMeDAS), from the files behind the agency's own map. They may change without notice.
// `station` of a resort holds the station's number there (`id`).
import { t } from "./lang-9890b4440a.js";
import { localTime } from "./zones-0a0b4f3398.js";
import { store, getTwice } from "./net-c49612705a.js";

export const CREDIT = `<a href="https://www.jma.go.jp/bosai/amedas/">${t("Japan Meteorological Agency")}</a>`;

/**
 * Hourly readings of the station near the resort, from the first hour the page shows up to now:
 * { hours: { "2026-12-24T16:00": reading }, gaps: { time: "lost" or "late" }, latest: { depth, new24, time } }.
 * A gap is "lost" when its file did not load and "late" when the agency has not published it yet.
 * `which` names the entry in the resort's file: `station`, or `gauge`, which only measures precipitation.
 * Only values that passed the agency's quality check count. A missing one is null and is never filled in.
 */
export async function readings(resort, which = "station") {
  const root = `https://www.jma.go.jp/bosai/amedas/data/point/${resort[which].id}`;
  const now = Date.now(), hourOf = (ms) => localTime(resort.timezone, new Date(ms));
  const blockOf = (time) => `${time.slice(0, 10).replaceAll("-", "")}_${String(Math.floor(+time.slice(11, 13) / 3) * 3).padStart(2, "0")}`;
  // The files hold 3 hours each. From midnight on the device's clock, and at least 6 hours back.
  const blocks = new Set();
  const dayOf = (ms) => localTime(undefined, new Date(ms)).slice(0, 10), today = dayOf(now);
  for (let back = 0; back <= 24; back++) {
    const time = hourOf(now - back * 3600e3);
    if (back > 6 && dayOf(now - back * 3600e3) !== today) break;
    blocks.add(blockOf(time));
  }
  const key = `${resort.id}:${which}`;
  const saved = store.get(key) ?? {}, keep = {};
  const open = [blockOf(hourOf(now)), blockOf(hourOf(now - 20 * 60e3))]; // may still get readings
  const gaps = {};
  const files = await Promise.all([...blocks].map(async (block) => {
    try {
      const hours = saved[block] ?? readStation(await getTwice(`${root}/${block}.json`));
      if (!open.includes(block)) keep[block] = hours;
      return hours;
    } catch (error) {
      console.warn(error);
      const [day, hour] = [`${block.slice(0, 4)}-${block.slice(4, 6)}-${block.slice(6, 8)}`, +block.slice(9)];
      for (const h of [hour, hour + 1, hour + 2]) gaps[`${day}T${String(h).padStart(2, "0")}:00`] = error.status === 404 && open.includes(block) ? "late" : "lost";
      return null;
    }
  }));
  if (files.every((f) => !f)) throw new Error("No station readings");
  store.set(key, keep);
  const hours = Object.assign({}, ...files);
  delete hours.newest;
  const newest = Object.keys(hours).filter((t) => hours[t].depth != null).sort().at(-1);
  return { hours, gaps, newest: files.map((f) => f?.newest).filter(Boolean).sort((a, b) => (a.time < b.time ? 1 : -1))[0] ?? null, latest: newest ? { ...hours[newest], time: newest } : null };
}

function readStation(file) {
  const hours = {};
  for (const [k, r] of Object.entries(file)) {
    if (!k.endsWith("0000")) continue; // full hours only
    const good = (name) => (Array.isArray(r[name]) && r[name][0] != null && r[name][1] === 0 ? r[name][0] : null);
    const wind = good("wind"), dir = good("windDirection");
    hours[`${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}T${k.slice(8, 10)}:00`] = {
      temp: good("temp"), rh: good("humidity"), mm: good("precipitation1h"), snowCm: good("snow1h"),
      depth: good("snow"), new24: good("snow24h"), sun: good("sun1h"),
      wind: wind == null ? null : wind * 3.6, dir: dir ? (dir * 22.5) % 360 : null, // 16 points, 0 is calm
    };
  }
  // The last reading of all, because they come every 10 minutes.
  const last = Object.keys(file).sort().findLast((k) => file[k].temp?.[1] === 0 && file[k].temp[0] != null);
  if (last) hours.newest = { time: `${last.slice(0, 4)}-${last.slice(4, 6)}-${last.slice(6, 8)}T${last.slice(8, 10)}:${last.slice(10, 12)}`, temp: file[last].temp[0], rh: file[last].humidity?.[1] === 0 ? file[last].humidity[0] : null };
  return hours;
}
