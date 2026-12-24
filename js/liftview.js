// The words and pictures of the lift view: the panel beside the 3D view, and the card and labels in it.
import { STATUS } from "./lifts.js";
import { icon } from "./icons.js";
import { clock, metres } from "./units.js";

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
const long = (l) => `${l.length_source === "estimate" ? "about " : ""}${metres(l.length_m)}`;
const ride = (l) => `${l.ride_source === "estimate" ? "about " : ""}${l.ride_min} min`;
const at = (hour) => clock(`2000-01-01T${hour}`);

/** The panel. `when` turns a moment into words, and `state` holds { data, error, busy, picked }. */
export function liftPanel(lifts, { data, error, busy, picked }, when) {
  const count = (s) => lifts.filter((l) => l.status === s).length, used = Object.keys(NAMES).filter(count);
  const running = count("OPERATING") + count("OPERATION_SLOWED");
  const waiting = busy ? "Syncing…" : "Not synced";
  return `<h2>${data ? `${running} of ${lifts.length} lifts running` : "Lift status unknown"}</h2>
    <div class="lbar" aria-hidden="true">${used.map((s) => `<i class="${s === "UNKNOWN" ? "open" : ""}" style="--v:${LIFT_COLORS[s]};flex:${count(s)}"></i>`).join("")}</div>
    <p class="lkey">${used.map((s) => `<span>${dot(s)}${NAMES[s]} <b>${count(s)}</b></span>`).join("")}</p>
    <dl class="lsync"><div><dt>Official status last changed</dt><dd>${data?.officialUpdatedAt ? when(data.officialUpdatedAt) : waiting}</dd></div>
      <div><dt>Last sync with it</dt><dd>${data ? when(data.syncedAt) : waiting}</dd></div></dl>
    ${error ? `<p class="lbad">The official lift map can’t be reached${data ? " right now, so this is from the last sync" : ""}. Trying again every minute.</p>` : data?.stale ? '<p class="lbad">The map site says its own copy may be old.</p>' : ""}
    <ul class="llist" tabindex="-1">${lifts.map((l) => `<li><button data-lift="${l.id}" aria-pressed="${l.id === picked}">${dot(l.status)}
      <span><b>${l.name}</b><small><span>${kind(l)},</span> <span>${long(l)}, ${ride(l)}</span></small></span>
      <span class="lnow"><b>${NAMES[l.status]}</b><small>${l.close ? `${at(l.open)} to ${at(l.close)}` : plain(l.comment) || "No hours given"}</small></span></button></li>`).join("")}</ul>
    <p class="muted lfoot">Status and hours come from the <a href="${lifts.source}">lift map</a> that the resort’s page links to (gelandemap, with yukiyama’s data). Ride times marked “about” are worked out from the length and a usual speed.</p>`;
}

/** The card of the chosen lift, in the 3D view. */
export function liftCard(l, when) {
  const row = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  return `<button class="iconbtn" data-lift="" aria-label="Close">${icon("close")}</button><h3>${l.name}</h3>
    <p class="lstate">${dot(l.status)}<b>${NAMES[l.status]}</b></p>${l.comment ? `<p class="muted">${plain(l.comment)}</p>` : ""}
    <dl>${row("Type", kind(l))}${row("Closes", l.close ? at(l.close) : "not given")}${row("Length", long(l))}${row("Ride", ride(l))}${l.updatedAt ? row("Changed", when(l.updatedAt)) : ""}</dl>`;
}
export const liftTag = (l) => `<button class="ltag" data-lift="${l.id}" aria-label="${l.name}, ${NAMES[l.status]}">${dot(l.status)}${l.name}</button>`;
