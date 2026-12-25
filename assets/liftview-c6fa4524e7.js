// The words and pictures of the lift view: the panel beside the 3D view, and the card and labels in it.
import { STATUS } from "./lifts-d8b2ee32e1.js";
import { icon } from "./icons-af728f6ca7.js";
import { metres } from "./units-1275b4359a.js";

/** Green runs, orange is about to change or runs with limits, red is done for today and gray doesn't run. The words always stand beside it, and an unknown lift is also dashed. */
const GREEN = "#25b564", ORANGE = "#ff9417", RED = "#e5414b";
export const LIFT_COLORS = {
  OPERATING: GREEN, CLOSING: ORANGE, OPERATION_SLOWED: ORANGE, OPERATION_TEMPORARILY_SUSPENDED: ORANGE, STANDBY: ORANGE,
  TODAY_CLOSED: RED, SUSPENDED: "#7d8490", UNKNOWN: "#aab0bb",
};
const NAMES = { OPERATING: STATUS.OPERATING, CLOSING: "Closing soon", OPERATION_SLOWED: STATUS.OPERATION_SLOWED, OPERATION_TEMPORARILY_SUSPENDED: STATUS.OPERATION_TEMPORARILY_SUSPENDED,
  STANDBY: STATUS.STANDBY, TODAY_CLOSED: STATUS.TODAY_CLOSED, SUSPENDED: STATUS.SUSPENDED, UNKNOWN: "Status unknown" };
const SOON = 30; // minutes before its closing time that a running lift counts as closing
/**
 * The status to show at a time like "2026-12-25T15:40": a running lift near its published closing time is closing. Some resorts leave a lift as running
 * overnight. Outside its hours it then counts as finished or not started, unless the status was set in that time: `changed` is when, in the same form.
 */
export function showing(l, now, changed) {
  const time = now.slice(11), day = now.slice(0, 11);
  if (l.status === "OPERATING" && l.close && l.open < l.close) {
    if (time > l.close && !(changed > day + l.close)) return { ...l, status: "TODAY_CLOSED", comment: `Its hours ended at ${l.close}. The resort still lists it as running` };
    if (time < l.open && !(changed >= day)) return { ...l, status: "STANDBY", comment: `Its hours start at ${l.open}. The resort already lists it as running` };
  }
  const minutes = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5), left = l.close ? minutes(l.close) - minutes(time) : Infinity;
  return l.status === "OPERATING" && left >= 0 && left <= SOON ? { ...l, status: "CLOSING" } : l;
}
const dot = (status) => `<i class="ldot${status === "UNKNOWN" ? " open" : ""}" style="--v:${LIFT_COLORS[status]}"></i>`;
// The feed's remarks are written by others, so they never go in as markup.
const plain = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const kind = (l) => `${l.type === "carpet" ? "Magic carpet" : `${l.seats}-person ${l.type === "gondola" ? "gondola" : l.grip === "detachable" ? "fast chair" : "chair"}`}`;
/** The same as a picture: a cabin or a chair, and how many people sit in it, from four on as a number. */
const seats = (l) => `<span class="seats" role="img" aria-label="${kind(l)}">${icon({ gondola: "gondola", carpet: "carpet" }[l.type] ?? "lift")}<span>${l.seats >= 4 ? `<b>${l.seats}×</b>${icon("person")}` : icon("person").repeat(l.seats ?? 0)}</span></span>`;
const long = (l) => `${l.length_source === "estimate" ? "about " : ""}${metres(l.length_m)}`;
const ride = (l) => `${l.ride_source === "estimate" ? "about " : ""}${l.ride_min} min`;
/** A remark, with the times in it as the page shows them. */
const remark = (text, at) => plain(text).replace(/\b\d{1,2}:\d{2}\b/g, (t) => at(t.padStart(5, "0")));

/** The panel. The second value holds { data, error, busy, picked }, `at` shows a time of day at the resort, and `source` is what `sourceOf` in js/lifts.js gives. */
export function liftPanel(lifts, { data, picked }, at, source) {
  const count = (s) => lifts.filter((l) => l.status === s).length, used = Object.keys(NAMES).filter(count);
  const running = count("OPERATING") + count("CLOSING") + count("OPERATION_SLOWED");
  return `<h2>${data ? `${running} of ${lifts.length} lifts running` : "Lift status unknown"}</h2>
    <div class="lbar" aria-hidden="true">${used.map((s) => `<i class="${s === "UNKNOWN" ? "open" : ""}" style="--v:${LIFT_COLORS[s]};flex:${count(s)}"></i>`).join("")}</div>
    <p class="lkey">${used.map((s) => `<span>${dot(s)}${NAMES[s]} <b>${count(s)}</b></span>`).join("")}</p>
    <ul class="llist" tabindex="-1">${lifts.map((l, i) => `${l.of && l.of !== lifts[i - 1]?.of ? `<li class="lof">${l.of}</li>` : ""}<li><button data-lift="${l.id}" aria-pressed="${l.id === picked}">${dot(l.status)}
      <span><b>${l.name}</b><small>${seats(l)}<span>${long(l)}, ${ride(l)}</span></small></span>
      <span class="lnow"><b style="--v:${LIFT_COLORS[l.status]}">${NAMES[l.status]}</b><small>${l.close ? `${at(l.open)} to ${at(l.close)}` : remark(l.comment, at) || "No hours given"}</small></span></button></li>`).join("")}</ul>
    <p class="muted lfoot">Status and hours: the resort’s <a href="${source.page}">lift page</a> (${source.credit}). “About” means estimated from the length and a usual speed.</p>`;
}

const LATE = [3, 10]; // minutes without a sync, which runs every minute: from here on orange, and red
/** When the official status last changed and when this page last read it. `when` turns a moment into words. */
export function liftTimes({ data, error, busy }, when) {
  if (!data) return `<span class="${busy ? "" : "sync2"}">${busy ? "Syncing…" : error ? "Not synced, trying again" : "Not synced"}</span>`;
  const old = (Date.now() - Date.parse(data.syncedAt)) / 6e4, n = old <= LATE[0] ? 0 : old <= LATE[1] ? 1 : 2;
  return `<span>Official update <b>${data.officialUpdatedAt ? when(data.officialUpdatedAt) : "not given"}</b></span><span>Last sync <b class="sync${n}">${when(data.syncedAt)}</b>${n ? `<span class="sr"> late</span>` : ""}</span>
    ${error ? "<span>Can’t sync, trying again</span>" : data.stale ? "<span>The source may be old</span>" : ""}`;
}
/** The card of the chosen lift, in the 3D view. */
export function liftCard(l, at) {
  const row = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<button class="iconbtn" data-lift="" aria-label="Close">${icon("close")}</button><h3>${l.name}</h3>
    <p class="lstate">${dot(l.status)}<b style="--v:${LIFT_COLORS[l.status]}">${NAMES[l.status]}</b></p>${l.comment ? `<p class="muted">${remark(l.comment, at)}</p>` : ""}
    <dl>${row("Type", seats(l))}${row("Closes", l.close ? at(l.close) : "not given")}${row("Length", long(l))}${row("Ride", ride(l))}</dl>${l.modelNames.length ? "" : `<p class="muted">Not in the 3D view</p>`}`;
}
export const liftTag = (l) => `<button class="ltag"${l.modelNames.length ? "" : " hidden"} data-lift="${l.id}" aria-label="${l.name}, ${NAMES[l.status]}">${dot(l.status)}${l.name}</button>`;
