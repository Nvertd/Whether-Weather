// The page shows the time of the device. The weather comes in the resort's own time, and is turned into the device's here.
const formats = new Map();
/** Date and time in a time zone, as "2026-12-24T17:05". Without a zone it is the device's own. */
export function localTime(timezone, date = new Date()) {
  if (!formats.has(timezone)) formats.set(timezone, new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }));
  const p = Object.fromEntries(formats.get(timezone).formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
/** Minutes that a time zone is ahead of UTC at a moment. */
const ahead = (timezone, ms) => { const at = Math.floor(ms / 6e4) * 6e4; return Math.round((Date.parse(`${localTime(timezone, new Date(at))}Z`) - at) / 6e4); };
/** The moment of a time like "2026-12-24T20:00" in a time zone. */
export function momentOf(timezone, time) {
  const ms = Date.parse(`${time}Z`), first = ms - ahead(timezone, ms) * 6e4;
  return ms - ahead(timezone, first) * 6e4; // again, for the hours around a change of the clocks
}
/** Whether the device's clock shows the same as the resort's at a moment. */
export const sameClock = (timezone, ms) => ahead(timezone, ms) === ahead(undefined, ms);
/** "UTC+9" or "UTC−3:30". */
export function offsetName(timezone, ms) {
  const min = ahead(timezone, ms), all = Math.abs(min);
  return `UTC${min < 0 ? "−" : "+"}${Math.floor(all / 60)}${all % 60 ? `:${String(all % 60).padStart(2, "0")}` : ""}`;
}
// Short names that browsers only know for their own country.
const CODES = { "Asia/Tokyo": "JST", "Asia/Seoul": "KST", "Asia/Taipei": "CST", "Asia/Shanghai": "CST", "Asia/Hong_Kong": "HKT", "Asia/Macau": "CST", "Asia/Singapore": "SGT", "Asia/Manila": "PST", "Asia/Bangkok": "ICT", "Asia/Ho_Chi_Minh": "ICT", "Asia/Saigon": "ICT", "Asia/Jakarta": "WIB", "Asia/Kolkata": "IST", "Asia/Calcutta": "IST", "Asia/Kuala_Lumpur": "MYT" };
/** The short name of a time zone at a moment, such as JST or EST. Empty when it has none. */
export function zoneCode(timezone, ms) {
  const zone = timezone ?? new Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (CODES[zone]) return CODES[zone];
  for (const language of ["en-US", "en-GB", "en-AU", "en-NZ", "en-CA"]) {
    const name = new Intl.DateTimeFormat(language, { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date(ms)).find((p) => p.type === "timeZoneName")?.value;
    if (name && /^[A-Z]{2,5}$/.test(name) && (name !== "UTC" || zone === "UTC")) return name;
  }
  return "";
}
