// Happo One lift status, and facts about each lift.
// The resort's lift page (happo-one.jp/en/gelande/lift-report) shows a map from gelandemap.com. This reads
// that map's public data, which any page may read, also one opened as a file. The data behind it is yukiyama's.

export const LIFT_PAGE = "https://gelandemap.com/v/happo-one?theme=english";
const FEED = "https://gelandemap.com/api/public/external/yukiyama?skiarea=229";
const EVERY = 60e3; // the feed itself is renewed once a minute

export const STATUS = {
  OPERATING: "Running",
  OPERATION_SLOWED: "Running slowly",
  STANDBY: "Not started yet",
  OPERATION_TEMPORARILY_SUSPENDED: "On hold",
  SUSPENDED: "Not running",
  TODAY_CLOSED: "Finished for today",
  UNKNOWN: "Unknown",
};

// Lengths: surfsnow.jp/guide/htm/r0142gc1.htm. They agree with the map to within 10%, except Kokusai 1:
// 970 m there, about 1,300 m between its two stations on the map, so that one is measured on the map.
// `grip` is how the cable holds the chairs. Detachable ones slow down in the stations and run faster between them.
const TABLE = [
  // feed id, name, nodes in models/happo-one.json, type, seats, grip, length in m
  [60, "Gondola Adam", ["Gondola Adam"], "gondola", 6, "detachable", 2064],
  [53, "Grat Quad", ["Grat Quad"], "chair", 4, "detachable", 598],
  [54, "Alpen Quad", ["Alpen Quad"], "chair", 4, "detachable", 782],
  [55, "Usagidaira Pair", ["Usagidaira Pair"], "chair", 2, "fixed", 488],
  [67, "Kurobishi Quad", ["Kurobishi Quad"], "chair", 4, "fixed", 275],
  [68, "Kurobishi 3", ["Kurobishi 3"], "chair", 2, "fixed", 415],
  [64, "Panorama Pair", ["Panorama Pair"], "chair", 2, "fixed", 702],
  [66, "Kokusai 3", ["Kokusai 3 (A)", "Kokusai 3 (B)"], "chair", 2, "fixed", 690],
  [65, "Kokusai 1", ["Kokusai 1"], "chair", 2, "fixed", 1300],
  [69, "Skyline 2", ["Skyline 2"], "chair", 2, "fixed", 953],
  [56, "Riesen Quad", ["Riesen Quad"], "chair", 4, "detachable", 1682],
  [59, "Nakiyama 3", ["Nakiyama 3 (A)", "Nakiyama 3 (B)"], "chair", 3, "fixed", 609],
  [58, "Nakiyama 2", ["Nakiyama 2 (A)"], "chair", 2, "fixed", 263],
  [62, "Shirakaba 1", ["Shirakaba 1"], "chair", 2, "fixed", 400],
  [63, "Shirakaba 2", ["Shirakaba 2"], "chair", 2, "fixed", 312],
  [72, "Sakka Kitaone Quad", ["Sakka Kitaone Quad"], "chair", 4, "detachable", 1099],
  [71, "Sakka 3", ["Sakka 3"], "chair", 3, "fixed", 360],
  [70, "Sakka 2", ["Sakka 2"], "chair", 2, "fixed", 558],
  [73, "Kitaone 3", ["Kitaone 3"], "chair", 2, "fixed", 465],
];
const MEASURED = new Set([65]);
const PUBLISHED_RIDE = { 60: 8 }; // minutes, shinshu-style.com. Those found for other lifts are for summer walkers, at a slower speed
const SPEED = { detachable: 4, fixed: 2 }; // m/s, typical for such lifts, not measured here

/** What never changes about each lift. Usable on its own, also while the live status can't be read. */
export const LIFTS = TABLE.map(([id, name, modelNames, type, seats, grip, length_m]) => ({
  id, name, modelNames, type, seats, grip, length_m,
  length_source: MEASURED.has(id) ? "estimate" : "published",
  ride_min: PUBLISHED_RIDE[id] ?? Math.max(1, Math.round(length_m / SPEED[grip] / 60)),
  ride_source: PUBLISHED_RIDE[id] ? "published" : "estimate",
}));

const COMMENTS = { "営業期間外": "Closed for this part of the season" };
/** The resort's remark in English where it has a known form, otherwise as written. */
export function remark(text) {
  const last = /^上り最終(\d{1,2}:\d{2})$/.exec(text), runs = /^コース閉鎖(\d{1,2}:\d{2})$/.exec(text);
  return last ? `Last ride up ${last[1]}` : runs ? `Runs close ${runs[1]}` : COMMENTS[text] ?? text;
}

const hour = (text) => (/^\d{1,2}:\d{2}$/.test(text ?? "") ? text.padStart(5, "0") : null);

/** Turns the feed into what the page shows. Times are ISO, UTC; opening and closing are Japan time. */
export function readLifts(feed, syncedAt) {
  if (!feed?.enabled || !LIFTS.some((lift) => feed.lifts?.[lift.id])) throw new Error("The lift page has no status to read");
  return {
    syncedAt,
    officialUpdatedAt: feed.updatedAt ?? null,
    sourceFetchedAt: feed.fetchedAt ?? null,
    // The map site's own flag, passed on. It is not documented; it seems to mean that the site could not renew its
    // copy from yukiyama lately, so the statuses may be old. Also true here when the flag is missing.
    // It does not mean that a status is hours old: that is normal at night, see officialUpdatedAt.
    stale: feed.stale !== false,
    sourceUrl: LIFT_PAGE,
    lifts: LIFTS.map((lift) => {
      const now = feed.lifts[lift.id];
      const status = now && Object.hasOwn(STATUS, now.status) ? now.status : "UNKNOWN";
      const open = hour(now?.startTime), close = hour(now?.endTime);
      return {
        ...lift, name_ja: now?.name ?? null,
        status, statusLabel: STATUS[status], comment: remark(now?.comment ?? ""), updatedAt: now?.updateDate ?? null,
        // Out of season the feed can keep one leftover hour, which says nothing
        open: close ? open : null, close: open ? close : null,
      };
    }),
  };
}

let answer = null, tried = -Infinity;
/**
 * The lifts now. Asks the site at most once a minute, however often it is called: until then every call gets
 * the same answer, also when that is a failure. Rejects when the site can't be reached or its data can't be read.
 */
export function loadLifts() {
  if (answer && Date.now() - tried < EVERY) return answer;
  tried = Date.now();
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("The lift page took too long")), 20e3); });
  const get = fetch(FEED).then((res) => {
    if (!res.ok) throw new Error(`The lift page answered ${res.status}`);
    return res.json();
  });
  answer = Promise.race([get, late])
    .then((feed) => readLifts(feed, new Date().toISOString()))
    .finally(() => clearTimeout(timer));
  return answer;
}
