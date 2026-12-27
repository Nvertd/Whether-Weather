// The live status of lifts that the feed of js/sources/gelandemap.js leaves out, from the resort's page on hakubavalley.com. A page can't read that one itself, so our own
// small helper does: worker/helper.js. `helper` in a resort's `lifts` is the resort's name there, and `written` of a lift its name in the table of that page.
import { remark } from "./gelandemap-4684e539ff.js";

export const address = (name) => `https://whether-weather.nvertd.workers.dev/lifts/${name}`;
const OLD = 6 * 3600e3; // ms: the page is renewed at least every hour, so an older one has stopped

// The first that fits counts, because "運行準備中" also holds "運行"
const STATUS = [[/減速/, "OPERATION_SLOWED"], [/準備|待機/, "STANDBY"], [/一時|見合/, "OPERATION_TEMPORARILY_SUSPENDED"], [/営業時間外|終了/, "TODAY_CLOSED"], [/運休|休止/, "SUSPENDED"], [/^(運行|営業)中$/, "OPERATING"]];
/** A status in the words of that page as one of STATUS in js/lifts.js. */
export const statusOf = (words) => STATUS.find(([like]) => like.test(words))?.[1] ?? "UNKNOWN";

/** The status of one lift by its name there, or nothing. Null when the answer is old or empty. */
export function read(answer, at = Date.now()) {
  if (!answer?.lifts?.length || !(at - Date.parse(answer.updatedAt) < OLD)) return null;
  return (name) => {
    const now = answer.lifts.find((l) => l.name === name);
    return now && { status: statusOf(now.status), comment: remark(now.remark ?? ""), name_ja: now.name, updatedAt: null, open: null, close: null };
  };
}
