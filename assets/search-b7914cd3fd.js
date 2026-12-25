// The page that finds a resort. It covers the rest of the page while it is open.
import { RESORTS, SOON } from "./resorts-d465a6e006.js";
import { icon } from "./icons-977e50d492.js";

/** Lower case, without accents, hyphens and spaces, so that "happoone" and "Happo-One" are the same. */
const plain = (text) => text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** The resorts that hold every word of the query in their name, place or other names. */
export function findResorts(query, list) {
  const words = query.split(/\s+/).map(plain).filter(Boolean);
  return list.filter((r) => { const text = plain(`${r.name} ${r.place} ${r.also ?? ""}`); return words.every((w) => text.includes(w)); });
}

/** Fills `box` with the search page. `choose` gets the id of a picked resort, or nothing to go back. */
export function startSearch(box, choose) {
  box.innerHTML = `<div class="searchtop"><button class="iconbtn" data-back aria-label="Back">${icon("back")}</button><h1>Resorts</h1></div>
    <label class="searchbox">${icon("search")}<span class="sr">Search resorts</span><input type="search" placeholder="Search by name or place" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="worldmap" role="group" aria-label="Map of the resorts"></div>
    <div class="found" aria-live="polite"></div>`;
  let map = null; // comes the first time that the page opens, because its coasts are a large file
  const getMap = async () => {
    try {
      const { startMap } = await import("./worldmap-9f6bcf0cf2.js");
      map ??= startMap(box.querySelector(".worldmap"), [...RESORTS, ...SOON]);
      list();
    } catch (error) { console.warn(error); } // the list works without it
  };
  const input = box.querySelector("input"), found = box.querySelector(".found");
  const names = (r) => `<span><b>${r.name}</b><small>${r.place}</small></span>`;
  function list() {
    const open = findResorts(input.value, RESORTS), soon = findResorts(input.value, SOON);
    found.innerHTML = (open.length ? `<h2>Available</h2><ul class="card">${open.map((r) => `<li><button class="place" data-resort="${r.id}">${names(r)}${icon("chevron", "go")}</button></li>`).join("")}</ul>` : "")
      + (soon.length ? `<h2>More resorts</h2><ul class="card">${soon.map((r) => `<li class="place soon">${names(r)}<em>Not available yet</em></li>`).join("")}</ul>` : "")
      || '<p class="notice">No resort matches your search.</p>';
    map?.show([...open, ...soon], Boolean(input.value.trim()));
  }
  input.addEventListener("input", list);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") found.querySelector("[data-resort]")?.click();
  });
  box.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-resort]");
    if (pick) choose(pick.dataset.resort); else if (e.target.closest("[data-back]")) choose();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) choose(); });
  return { open() { input.value = ""; list(); input.focus({ preventScroll: true }); if (!map) getMap(); } };
}
