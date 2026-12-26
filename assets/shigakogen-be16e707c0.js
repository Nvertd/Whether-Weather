// The live status of lifts from the Shiga Kogen Tourism Association, which its own lift page and that of the lift companies show. Any page may read it.
// One answer holds all 18 areas, with the length and the ride time of each lift. It gives no time of its last change.
// `lifts` of a resort holds the area's name in the address of its lift page (`id`).

import { t } from "./lang-7834c5b664.js";

export const page = ({ id }) => `https://www.shigakogen-ski.or.jp/lift/${id}/`;
export const address = () => "https://system.shigakogen.gr.jp/api/lift/";
export const EVERY = 60e3; // ms: it is never kept by the browser, and nothing says how often it changes
export const CREDIT = t("Shiga Kogen Tourism Association");

// The words of the lift page: 運行中 Open, 運休中 Closed, 準備中 Standby, 閉鎖中 Closed, 天候回復待ち Standby
const STATUS = { 1: "OPERATING", 2: "SUSPENDED", 3: "STANDBY", 4: "SUSPENDED", 5: "OPERATION_TEMPORARILY_SUSPENDED" };
const REMARKS = { 5: t("Waiting for better weather") };
const hour = (text) => (/^\d{1,2}:\d{2}$/.test(text ?? "") ? text.padStart(5, "0") : null);

/** The same as in js/sources/gelandemap.js. */
export function read(feed) {
  if (!Array.isArray(feed)) return null;
  const all = new Map(feed.flatMap((area) => area.lift ?? []).map((l) => [String(l.id), l]));
  return {
    officialUpdatedAt: null, sourceFetchedAt: null, stale: false,
    of(id) {
      const now = all.get(String(id));
      if (!now) return null;
      const open = hour(now.biztime?.open), close = hour(now.biztime?.close), given = open && close && open !== close; // 00:00 to 00:00 stands for none
      return { status: STATUS[now.status] ?? "UNKNOWN", comment: REMARKS[now.status] ?? "", name_ja: now.name?.ja ?? null, updatedAt: null, open: given ? open : null, close: given ? close : null };
    },
  };
}
