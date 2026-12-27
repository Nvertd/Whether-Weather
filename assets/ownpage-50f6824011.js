// The live status of lifts from a resort's own page. A page can't read that one itself, so our own small helper does and gives every resort's in one form: worker/helper.js.
// `lifts` of a resort holds its name there (`id`), the page for people (`page`), and as `id` of each lift the name that the resort's page gives it.
import { t, lang } from "./lang-9890b4440a.js";
import { localTime } from "./zones-0a0b4f3398.js";

export const page = ({ page }) => page;
export const address = ({ id }) => `https://whether-weather.nvertd.workers.dev/lifts/${id}`;
export const EVERY = 60e3; // ms: the helper asks the resort at most once a minute
export const CREDIT = t("the resort’s own page");

const REMARKS = [[/^\d{4}-\d{2}シーズン準備中$/, t("Not open yet this season")], [/^斑尾高原への連絡コースは閉鎖中$/, t("The run over to Madarao Kogen is closed")], [/^野尻湖テラス観光リフトのみ運行$/, t("Sightseeing only")]];
const remark = (text) => (lang === "ja" ? text : REMARKS.find(([like]) => like.test(text))?.[1] ?? text);

/**
 * The answer of the helper in the page's own form, like js/sources/gelandemap.js. Null when it holds no status.
 * Some resorts renew their page only a few times a day. What it said yesterday doesn't tell what runs now, so in the hours of a lift such a status is unknown until the page is renewed.
 */
export function read(answer, at = Date.now()) {
  if (!answer?.lifts?.length) return null;
  const now = localTime("Asia/Tokyo", new Date(at)), old = answer.updatedAt && localTime("Asia/Tokyo", new Date(answer.updatedAt)).slice(0, 10) < now.slice(0, 10), clock = now.slice(11, 16);
  return {
    officialUpdatedAt: answer.updatedAt ?? null, sourceFetchedAt: null, stale: false,
    of(id) {
      const lift = answer.lifts.find((l) => l.name.toLowerCase() === id.toLowerCase());
      if (!lift) return null;
      const { open = null, close = null } = lift, runs = lift.status === "OPERATING" || lift.status === "OPERATION_SLOWED";
      const unknown = old && (open ? clock >= open && clock <= close : runs);
      return { status: unknown ? "UNKNOWN" : lift.status, comment: remark(lift.remark ?? ""), name_ja: null, updatedAt: null, open, close };
    },
  };
}
