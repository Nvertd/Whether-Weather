// Finding resorts, and which of them belong together.
import { areaIn, areaNames, placeWords } from "./places-43f5709c4c.js";

/** Other names of an area that the search finds. An area without any needs no entry here. */
const AREAS = Object.fromEntries(Object.entries({
  "Hakuba Valley": "白馬バレー", "Shiga Kogen": "志賀高原", "Lake Shirakaba": "白樺湖 Shirakabako", Myoko: "妙高高原 Myoko Kogen", Madarao: "斑尾", Niseko: "ニセコ Niseko United",
  Sapporo: "札幌", Yuzawa: "越後湯沢 Echigo-Yuzawa", Minamiuonuma: "南魚沼", "Sugadaira Kogen": "菅平高原", Gujo: "郡上", Katashina: "片品", Minakami: "みなかみ", Tsumagoi: "嬬恋",
  Bandai: "磐梯 裏磐梯 Urabandai", Minamiaizu: "南会津 会津高原 Aizu Kogen", Itoigawa: "糸魚川", "Kita-Shiga": "北志賀",
}).map(([area, more]) => [areaIn(area), `${areaNames(area)} ${more}`]));

/** Lower case, without accents, hyphens and spaces, so that "happoone" and "Happo-One" are the same. */
const plain = (text) => text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const wordsOf = (query) => query.split(/\s+/).map(plain).filter(Boolean);
/** Puts the resorts that are linked with a found one right after it, also those that don't match themselves. */
const together = (found, list) => [...new Set(found.flatMap((r) => (r.linked ? [r, ...found.filter((o) => o.linked === r.linked), ...list.filter((o) => o.linked === r.linked)] : [r])))];
/** How well a text holds all the words. `how`: 2 when each one starts a word of it, 1 when it only holds them, 0 when it doesn't. `at`: how many letters stand before the match. */
function fit(words, text) {
  const parts = text.split(/[^\p{L}\p{M}\p{N}]+/u).map(plain), all = parts.join("");
  if (!words.every((w) => all.includes(w))) return { how: 0, at: 0 };
  const starts = parts.map((_, i) => parts.slice(0, i).join("").length), at = words.map((w) => starts.find((s) => all.startsWith(w, s)));
  return at.includes(undefined) ? { how: 1, at: Math.min(...words.map((w) => all.indexOf(w))) } : { how: 2, at: Math.min(...at) };
}
/** The resorts that hold every word of the query in their name, place, area or other names. The best come first: by the area's name,
    then where the words start a word (in the name, then elsewhere), then where they are only inside of one. Among those, the match that
    is nearer to the front of the name comes first, also between the resorts of one area. Equal ones keep their order. Linked resorts always come together. */
export function findResorts(query, list) {
  const words = wordsOf(query);
  if (!words.length) return together(list, list);
  const rank = (r) => {
    const area = r.area ? fit(words, r.area) : { how: 0 }, called = r.area && !area.how ? fit(words, `${r.area} ${AREAS[r.area] ?? ""}`) : { how: 0 };
    const name = fit(words, r.name), rest = fit(words, `${r.name} ${r.place} ${r.also ?? ""} ${r.area ?? ""} ${AREAS[r.area] ?? ""}`);
    if (!rest.how) return null;
    const part = r.place.split(", ").findIndex((p) => fit(words, p).how); // the town comes before the prefecture
    const inside = [name.how ? 2 - name.how : 2, name.at]; // the order in the area
    if (area.how) return [2 - area.how, area.at, ...inside];
    if (called.how) return [4 - called.how, called.at, ...inside];
    return name.how === 2 ? [4, name.at] : rest.how === 2 ? [5, part < 0 ? 9 : part] : name.how ? [6, name.at] : [7, part < 0 ? 9 : part];
  };
  const before = (a, b) => { const i = a.findIndex((v, n) => v !== b[n]); return i < 0 ? 0 : a[i] - b[i]; };
  return together(list.map((r) => [rank(r), r]).filter(([n]) => n).sort((a, b) => before(a[0], b[0])).map(([, r]) => r), list);
}
/** The texts with the letters that a query matches in <mark>. A word is only marked in the first text that holds it, at the start of a word if it can. */
export function markMatches(query, ...texts) {
  let words = wordsOf(query);
  return texts.map((text) => {
    const letters = [...text], from = [], starts = new Set(); // `from`: the letter that each plain one comes from
    let all = "";
    letters.forEach((letter, i) => {
      const p = plain(letter);
      if (p && !plain(letters[i - 1] ?? "")) starts.add(all.length);
      for (const one of p) { all += one; from.push(i); }
    });
    const on = new Set();
    words = words.filter((w) => {
      const at = [...starts].find((s) => all.startsWith(w, s)) ?? all.indexOf(w);
      if (at < 0) return true;
      for (let i = from[at]; i <= from[at + w.length - 1]; i++) on.add(i);
      return false;
    });
    return letters.map((letter, i) => `${on.has(i) && !on.has(i - 1) ? "<mark>" : ""}${letter}${on.has(i) && !on.has(i + 1) ? "</mark>" : ""}`).join("");
  });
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
export const nameFor = (resorts) => (resorts[0].area && resorts.every((r) => r.area === resorts[0].area) ? resorts[0].area : placeWords(shared(resorts.map((r) => r.place))));
