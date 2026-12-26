// The lifts of a resort: facts that never change, and their live status. The facts are in the resort's own file, and what reads the
// status is a source like js/sources/gelandemap.js. Every source gives the same: page, address, EVERY, CREDIT and read. Times are ISO, UTC; opening and closing are the resort's.
import { t } from "./lang-9890b4440a.js";
import * as gelandemap from "./gelandemap-4684e539ff.js";
import * as shigakogen from "./shigakogen-c0c556c163.js";
import * as hakubavalley from "./hakubavalley-8f77338b39.js";
import * as ownpage from "./ownpage-50f6824011.js";

const SOURCES = { gelandemap, shigakogen, ownpage };

export const STATUS = {
  OPERATING: t("Running"),
  OPERATION_SLOWED: t("Running slowly"),
  STANDBY: t("Not started yet"),
  OPERATION_TEMPORARILY_SUSPENDED: t("On hold"),
  SUSPENDED: t("Not running"),
  TODAY_CLOSED: t("Finished for today"),
  UNKNOWN: t("Unknown"),
};

const SPEED = { detachable: 4, fixed: 2 }; // m/s, typical for lifts whose chairs let go of the cable in the stations and for those that don't. Not measured here

/** What never changes about each lift. Usable on its own, also while the live status can't be read. */
export const factsOf = ({ lifts }) => lifts.list.map(({ id, name, type, seats, grip, length, parts = [name], measured, ride }) => ({
  id, name, modelNames: parts, type, seats, grip, length_m: length,
  length_source: measured ? "estimate" : "published",
  ride_min: ride ?? Math.max(1, Math.round(length / SPEED[grip] / 60)),
  ride_source: ride ? "published" : "estimate",
}));
/** Where the status comes from, for the words under the list. */
export const sourceOf = ({ lifts }) => ({ page: lifts.page ?? SOURCES[lifts.source].page(lifts), credit: SOURCES[lifts.source].CREDIT });

// Which one counts where a source has several entries for one lift, for example one for the day and one for the evening
const FIRST = ["OPERATING", "OPERATION_SLOWED", "OPERATION_TEMPORARILY_SUSPENDED", "STANDBY", "TODAY_CLOSED", "SUSPENDED"];
const rank = (live) => (FIRST.indexOf(live.status) + FIRST.length + 1) % (FIRST.length + 1);

/** The lifts before the source has answered: every status is unknown. */
export const unknownLifts = (resort) => factsOf(resort).map((l) => ({ ...l, status: "UNKNOWN", name_ja: null, comment: "", updatedAt: null, open: null, close: null }));

/** Turns the answer of the source into what the page shows. `more` is that of the helper, for the lifts that the source leaves out. */
export function readLifts(resort, answer, syncedAt, more = null) {
  const now = SOURCES[resort.lifts.source].read(answer), extra = hakubavalley.read(more), live = resort.lifts.list.map(({ id, entries = [id], written }) => (written && extra?.(written)) || entries.map((n) => now?.of(n)).filter(Boolean).sort((a, b) => rank(a) - rank(b))[0]);
  if (!live.some(Boolean)) throw new Error("The lift page has no status to read");
  const { of, ...about } = now;
  return {
    syncedAt, ...about,
    lifts: unknownLifts(resort).map((lift, i) => {
      const said = live[i] ?? resort.lifts.list[i].without; // what the resort says about a lift that the source leaves out
      if (said?.written && said.written === resort.lifts.list[i].idle) return { ...lift, comment: said.comment, name_ja: said.name_ja, status: "SUSPENDED" }; // one entry for two lifts, of which the other one runs
      return { ...lift, ...said, status: Object.hasOwn(STATUS, said?.status ?? "") ? said.status : "UNKNOWN" };
    }),
  };
}

const answers = new Map(); // address: { tried, answer }, because linked resorts can share a source
/**
 * The lifts now. Asks the source at most as often as it is renewed, however often this is called: until then every call gets
 * the same answer, also when that is a failure. Rejects when the source can't be reached or its data can't be read.
 */
export async function loadLifts(resort) {
  const { address, EVERY } = SOURCES[resort.lifts.source], { helper } = resort.lifts;
  const now = (from) => {
    if (!(Date.now() - answers.get(from)?.tried < EVERY)) answers.set(from, { tried: Date.now(), answer: ask(from) });
    return answers.get(from).answer;
  };
  const more = helper && now(hakubavalley.address(helper)).then(({ feed }) => feed, (error) => { console.warn(error); return null; }); // without it only its lifts are unknown
  const { feed, syncedAt } = await now(address(resort.lifts));
  return readLifts(resort, feed, syncedAt, await more);
}
async function ask(from) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("The lift page took too long")), 20e3); });
  const get = fetch(from).then(async (res) => {
    if (!res.ok) throw new Error(`The lift page answered ${res.status}`);
    return { feed: await res.json(), syncedAt: new Date().toISOString() };
  });
  try { return await Promise.race([get, late]); } finally { clearTimeout(timer); }
}
