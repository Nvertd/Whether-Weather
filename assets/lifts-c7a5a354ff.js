// The lifts of a resort: facts that never change, and their live status. The facts are in the resort's own file, and what reads the
// status is a source like js/sources/gelandemap.js. Every source gives the same: page, address, EVERY, CREDIT and read. Times are ISO, UTC; opening and closing are the resort's.
import * as gelandemap from "./gelandemap-66c4cf883d.js";

const SOURCES = { gelandemap };

export const STATUS = {
  OPERATING: "Running",
  OPERATION_SLOWED: "Running slowly",
  STANDBY: "Not started yet",
  OPERATION_TEMPORARILY_SUSPENDED: "On hold",
  SUSPENDED: "Not running",
  TODAY_CLOSED: "Finished for today",
  UNKNOWN: "Unknown",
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
export const sourceOf = ({ lifts }) => ({ page: SOURCES[lifts.source].page(lifts), credit: SOURCES[lifts.source].CREDIT });

/** Turns the answer of the source into what the page shows. */
export function readLifts(resort, answer, syncedAt) {
  const facts = factsOf(resort), now = SOURCES[resort.lifts.source].read(answer);
  if (!now || !facts.some(({ id }) => now.of(id))) throw new Error("The lift page has no status to read");
  const { of, ...about } = now;
  return {
    syncedAt, ...about,
    lifts: facts.map((lift) => {
      const live = of(lift.id), status = Object.hasOwn(STATUS, live?.status ?? "") ? live.status : "UNKNOWN";
      return { ...lift, name_ja: null, comment: "", updatedAt: null, open: null, close: null, ...live, status };
    }),
  };
}

let answer = null, tried = -Infinity;
/**
 * The lifts now. Asks the source at most as often as it is renewed, however often this is called: until then every call gets
 * the same answer, also when that is a failure. Rejects when the source can't be reached or its data can't be read.
 */
export function loadLifts(resort) {
  const { address, EVERY } = SOURCES[resort.lifts.source];
  if (answer && Date.now() - tried < EVERY) return answer;
  tried = Date.now();
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("The lift page took too long")), 20e3); });
  const get = fetch(address(resort.lifts)).then((res) => {
    if (!res.ok) throw new Error(`The lift page answered ${res.status}`);
    return res.json();
  });
  answer = Promise.race([get, late])
    .then((feed) => readLifts(resort, feed, new Date().toISOString()))
    .finally(() => clearTimeout(timer));
  return answer;
}
