// The live status of lifts from gelandemap.com, the lift map that many Japanese resorts show on their own pages. This reads that map's public data,
// which any page may read, also one opened as a file. The data behind it is yukiyama's.
// `lifts` of a resort holds the map's name in its address (`id`) and the number of the ski area in the feed (`area`).

export const page = ({ id }) => `https://gelandemap.com/v/${id}?theme=english`;
export const address = ({ area }) => `https://gelandemap.com/api/public/external/yukiyama?skiarea=${area}`;
export const EVERY = 60e3; // ms: the feed itself is renewed once a minute
export const CREDIT = "gelandemap, with yukiyama’s data";

const COMMENTS = { "営業期間外": "Closed for this part of the season" };
/** The resort's remark in English where it has a known form, otherwise as written. */
export function remark(text) {
  const last = /^上り最終(\d{1,2}:\d{2})$/.exec(text), runs = /^コース閉鎖(\d{1,2}:\d{2})$/.exec(text);
  return last ? `Last ride up ${last[1]}` : runs ? `Runs close ${runs[1]}` : COMMENTS[text] ?? text;
}
const hour = (text) => (/^\d{1,2}:\d{2}$/.test(text ?? "") ? text.padStart(5, "0") : null);

/** The feed in the page's own form: { officialUpdatedAt, sourceFetchedAt, stale, of: (id) => the status of one lift, or nothing }. Null when it holds no status. */
export function read(feed) {
  if (!feed?.enabled || !feed.lifts) return null;
  return {
    officialUpdatedAt: feed.updatedAt ?? null,
    sourceFetchedAt: feed.fetchedAt ?? null,
    // The map site's own flag, passed on. It is not documented; it seems to mean that the site could not renew its
    // copy from yukiyama lately, so the statuses may be old. Also true here when the flag is missing.
    // It does not mean that a status is hours old: that is normal at night, see officialUpdatedAt.
    stale: feed.stale !== false,
    of(id) {
      const now = feed.lifts[id];
      if (!now) return null;
      const open = hour(now.startTime), close = hour(now.endTime);
      return {
        status: now.status, comment: remark(now.comment ?? ""), name_ja: now.name ?? null, updatedAt: now.updateDate ?? null,
        // Out of season the feed can keep one leftover hour, which says nothing
        open: close ? open : null, close: open ? close : null,
      };
    },
  };
}
