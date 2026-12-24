// The words and pictures of the lift view: the panel beside the 3D view, and the card and labels in it.
import { STATUS } from "./lifts-79c71b9d5a.js";
import { icon } from "./icons-76f5799683.js";
import { clock, metres } from "./units-ac0e581982.js";

/** One color for each status. The words always stand beside it, and an unknown lift is also dashed. */
export const LIFT_COLORS = {
  OPERATING: "#25b564", OPERATION_SLOWED: "#c3cc1f", STANDBY: "#3f8cff", OPERATION_TEMPORARILY_SUSPENDED: "#ff9417",
  SUSPENDED: "#e5414b", TODAY_CLOSED: "#9d7bea", UNKNOWN: "#aab0bb",
};
const NAMES = { ...STATUS, UNKNOWN: "Status unknown" };
const dot = (status) => `<i class="ldot${status === "UNKNOWN" ? " open" : ""}" style="--v:${LIFT_COLORS[status]}"></i>`;
// The feed's remarks are written by others, so they never go in as markup.
const plain = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const kind = (l) => `${l.seats}-person ${l.type === "gondola" ? "gondola" : l.grip === "detachable" ? "fast chair" : "chair"}`;
/** The same as a picture: a cabin or a chair, and how many people sit in it. */
const seats = (l) => `<span class="seats" role="img" aria-label="${kind(l)}">${icon(l.type === "gondola" ? "gondola" : "lift")}<span>${icon("person").repeat(l.seats)}</span></span>`;
const long = (l) => `${l.length_source === "estimate" ? "about " : ""}${metres(l.length_m)}`;
const ride = (l) => `${l.ride_source === "estimate" ? "about " : ""}${l.ride_min} min`;
const at = (hour) => clock(`2000-01-01T${hour}`);

/** The panel. The second value holds { data, error, busy, picked }. */
export function liftPanel(lifts, { data, picked }) {
  const count = (s) => lifts.filter((l) => l.status === s).length, used = Object.keys(NAMES).filter(count);
  const running = count("OPERATING") + count("OPERATION_SLOWED");
  return `<h2>${data ? `${running} of ${lifts.length} lifts running` : "Lift status unknown"}</h2>
    <div class="lbar" aria-hidden="true">${used.map((s) => `<i class="${s === "UNKNOWN" ? "open" : ""}" style="--v:${LIFT_COLORS[s]};flex:${count(s)}"></i>`).join("")}</div>
    <p class="lkey">${used.map((s) => `<span>${dot(s)}${NAMES[s]} <b>${count(s)}</b></span>`).join("")}</p>
    <ul class="llist" tabindex="-1">${lifts.map((l) => `<li><button data-lift="${l.id}" aria-pressed="${l.id === picked}">${dot(l.status)}
      <span><b>${l.name}</b><small>${seats(l)}<span>${long(l)}, ${ride(l)}</span></small></span>
      <span class="lnow"><b>${NAMES[l.status]}</b><small>${l.close ? `${at(l.open)} to ${at(l.close)}` : plain(l.comment) || "No hours given"}</small></span></button></li>`).join("")}</ul>
    <p class="muted lfoot">Status and hours come from the <a href="${lifts.source}">lift map</a> that the resort’s page links to (gelandemap, with yukiyama’s data). Ride times marked “about” are worked out from the length and a usual speed.</p>`;
}

/** When the official status last changed and when this page last read it. `when` turns a moment into words. */
export function liftTimes({ data, error, busy }, when) {
  if (!data) return `<span>${busy ? "Syncing…" : error ? "Not synced, trying again" : "Not synced"}</span>`;
  return `<span>Official update <b>${data.officialUpdatedAt ? when(data.officialUpdatedAt) : "not given"}</b></span><span>Last sync <b>${when(data.syncedAt)}</b></span>
    ${error ? "<span>Can’t sync, trying again</span>" : data.stale ? "<span>The source may be old</span>" : ""}`;
}
/** The card of the chosen lift, in the 3D view. */
export function liftCard(l) {
  const row = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<button class="iconbtn" data-lift="" aria-label="Close">${icon("close")}</button><h3>${l.name}</h3>
    <p class="lstate">${dot(l.status)}<b>${NAMES[l.status]}</b></p>${l.comment ? `<p class="muted">${plain(l.comment)}</p>` : ""}
    <dl>${row("Type", seats(l))}${row("Closes", l.close ? at(l.close) : "not given")}${row("Length", long(l))}${row("Ride", ride(l))}</dl>`;
}
export const liftTag = (l) => `<button class="ltag" data-lift="${l.id}" aria-label="${l.name}, ${NAMES[l.status]}">${dot(l.status)}${l.name}</button>`;
