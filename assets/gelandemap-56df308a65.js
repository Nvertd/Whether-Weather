// The live status of lifts from gelandemap.com, the lift map that many Japanese resorts show on their own pages. This reads that map's public data,
// which any page may read, also one opened as a file. The data behind it is yukiyama's.
// `lifts` of a resort holds the map's name in its address (`id`) and the number of the ski area in the feed (`area`).

import { t, lang, dateWords } from "./lang-646ac6fa7b.js";

export const page = ({ id }) => `https://gelandemap.com/v/${id}${lang === "ja" ? "" : "?theme=english"}`;
export const address = ({ area }) => `https://gelandemap.com/api/public/external/yukiyama?skiarea=${area}`;
export const EVERY = 60e3; // ms: the feed itself is renewed once a minute
export const CREDIT = t("gelandemap, with yukiyama’s data");

const COMMENTS = {
  "営業期間外": t("Closed for this part of the season"), "今季営業終了　Season Closed": t("Closed for the season"), "Opening Delayed": t("Opening delayed"), "本日クローズ": t("Closed today"),
  "観光営業のみ": t("Sightseeing only"), "営業準備中": t("Getting ready to open"),
  "ゴンドラが運休の際に運行いたします": t("Runs when the gondola doesn’t"), "輸送用リフト": t("For getting up and down the mountain"), "初級者向けコース": t("Beginner runs"),
  "アルプス第2営業": t("Of lifts 2 and 4, lift 2 runs"), "アルプス第4営業": t("Of lifts 2 and 4, lift 4 runs"),
  "白馬三山が望める絶景のオープンバーンです。": t("Open slope with a view of the three Hakuba peaks"), "全長約1,000ｍのレーシングコース": t("Racing course of about 1,000 m"),
};
const LASTING = new Set(["営業期間外", "今季営業終了　Season Closed", "Opening Delayed", "本日クローズ"]); // these are left standing for months
const LIMITS = new Set(["観光営業のみ"]); // a running lift that doesn't take skiers: said in the list too
/** The resort's remark, which is Japanese, in the language of the page where it has a known form, otherwise as written. */
export function remark(text) {
  if (lang === "ja") return text;
  const last = /^※?上り最終(\d{1,2})[:：](\d{2})$/.exec(text.normalize("NFKC")), ready = /^\(定刻(\d{1,2}:\d{2})\)準備ができ次第、運行いたします$/.exec(text), runs = /^コース閉鎖(\d{1,2}:\d{2})$/.exec(text);
  return last ? t("Last ride up {time}", { time: `${last[1]}:${last[2]}` }) : ready ? t("Starts at {time} or when it is ready", { time: ready[1] }) : runs ? t("Runs close {time}", { time: runs[1] }) : COMMENTS[text] ?? text;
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
      // A remark can stand since last season, so an old one tells from when it is
      const said = remark(now.comment ?? ""), days = (Date.parse(feed.fetchedAt) - Date.parse(now.updateDate)) / 864e5;
      const since = LASTING.has(now.comment) && days > 60 ? t(" (as of {month})", { month: dateWords(new Date(now.updateDate), { month: "short", year: "numeric" }) }) : "";
      const open = hour(now.startTime), close = hour(now.endTime);
      return {
        status: now.status, comment: said + since, limited: LIMITS.has(now.comment), written: now.comment ?? "", name_ja: now.name ?? null, updatedAt: now.updateDate ?? null,
        // Out of season the feed can keep one leftover hour, which says nothing
        open: close ? open : null, close: open ? close : null,
      };
    },
  };
}
