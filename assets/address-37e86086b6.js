// Each resort has its own address, like …/Whether-Weather/#nozawa-onsen, to share or to keep. The part after # is its id, so ids must not change.
// The head of page.html reads it before anything shows and puts the id in `picked`. An address without one opens the resort that was open last.
import { LIST } from "./list-46ace2b07a.js";

/** The address of a resort. Without an id, the one of the page of resorts on a first visit. */
export const addressOf = (id) => location.pathname + location.search + (id ? `#${id}` : "");
/** The resort that the address names now, or nothing. */
export const addressed = () => LIST.find((r) => r.id === location.hash.slice(1).toLowerCase())?.id;
