// Finding resorts, and which of them belong together.
import { AREAS } from "./resorts-0c72e7d3f5.js";

/** Lower case, without accents, hyphens and spaces, so that "happoone" and "Happo-One" are the same. */
const plain = (text) => text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** The resorts that hold every word of the query in their name, place, area or other names. */
export function findResorts(query, list) {
  const words = query.split(/\s+/).map(plain).filter(Boolean);
  return list.filter((r) => { const text = plain(`${r.name} ${r.place} ${r.also ?? ""} ${r.area ?? ""} ${AREAS[r.area] ?? ""}`); return words.every((w) => text.includes(w)); });
}
/** Every resort of the area that a resort is in, or nothing when no other one of `list` is there. */
export function areaOf(resort, list) {
  const all = resort.area ? list.filter((r) => r.area === resort.area) : [];
  return all.length > 1 ? all : null;
}
/** The smallest place that all share, such as "Nagano" for two resorts there. */
export function shared(places) {
  const [first, ...rest] = places.map((p) => p.split(", "));
  return first.find((_, i) => rest.every((r) => r.slice(-(first.length - i)).join() === first.slice(i).join())) ?? "";
}

/** The area that holds all the found resorts, as its resorts. Nothing when they are spread wider. */
export function oneArea(found, list) {
  return found.length && found.every((r) => r.area === found[0].area) ? areaOf(found[0], list) : null;
}

/** The name for several resorts: their area, or else the smallest place that all share. */
export const nameFor = (resorts) => (resorts[0].area && resorts.every((r) => r.area === resorts[0].area) ? resorts[0].area : shared(resorts.map((r) => r.place)));
