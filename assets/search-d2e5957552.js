// The page that finds a resort. It covers the rest of the page while it is open.
import { RESORTS } from "./resorts-f0a3ff31d4.js";
import { SOON } from "./soon-e4762bdc03.js";
import { areaOf, findResorts, oneArea, shared } from "./areas-1514964e20.js";
import { icon } from "./icons-977e50d492.js";

/** Fills `box` with the search page. `choose` gets the id of a picked resort, or nothing to go back. */
export function startSearch(box, choose) {
  box.innerHTML = `<div class="searchtop"><button class="iconbtn" data-back aria-label="Back">${icon("back")}</button><h1>Resorts</h1></div>
    <label class="searchbox">${icon("search")}<span class="sr">Search resorts</span><input type="search" placeholder="Search by name or place" autocomplete="off" spellcheck="false" enterkeyhint="search"></label>
    <div class="worldmap" role="group" aria-label="Map of the resorts"></div>
    <div class="found" aria-live="polite"></div>`;
  let map = null; // comes the first time that the page opens, because its coasts are a large file
  const getMap = async () => {
    try {
      const { startMap } = await import("./worldmap-1f95fb016b.js");
      map ??= startMap(box.querySelector(".worldmap"), all);
      list();
    } catch (error) { console.warn(error); } // the list works without it
  };
  const input = box.querySelector("input"), found = box.querySelector(".found");
  const all = [...RESORTS, ...SOON];
  const names = (name, place) => `<span><b>${name}</b><small>${place}</small></span>`;
  const entry = (r) => (r.id ? `<li><button class="place" data-resort="${r.id}">${names(r.name, r.place)}${icon("chevron", "go")}</button></li>`
    : `<li class="place soon">${names(r.name, r.place)}<em>Not available yet</em></li>`);
  let open; // the names of the areas that are unfolded
  /** An area with its resorts under it. It folds and unfolds. */
  const areaEntry = (name, members, n) => `<li><button class="place area" data-area="${name}" aria-expanded="${open.has(name)}" aria-controls="area${n}">${names(name, `${shared(areaOf(members[0], all).map((r) => r.place))}, ${areaOf(members[0], all).length} resorts`)}${icon("chevron", "chev")}</button>
    <ul id="area${n}" ${open.has(name) ? "" : "hidden"}>${members.map(entry).join("")}</ul></li>`;
  function list() {
    const hits = findResorts(input.value, all), asked = Boolean(input.value.trim()), done = new Set();
    open = new Set((asked ? hits : RESORTS).map((r) => r.area)); // a search unfolds what it finds. Without one, only areas with a resort that can be opened are unfolded
    const items = hits.map((r, n) => {
      if (!areaOf(r, all)) return entry(r);
      if (done.has(r.area)) return "";
      done.add(r.area);
      return areaEntry(r.area, hits.filter((o) => o.area === r.area), n);
    });
    found.innerHTML = hits.length ? `<ul class="card">${items.join("")}</ul>` : '<p class="notice">No resort matches your search.</p>';
    const area = asked && oneArea(hits, all);
    map?.show(area || hits, asked, hits);
  }
  input.addEventListener("input", list);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") found.querySelector("[data-resort]")?.click();
  });
  box.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-resort]"), area = e.target.closest("[data-area]");
    if (area) {
      const on = area.getAttribute("aria-expanded") !== "true";
      area.setAttribute("aria-expanded", on);
      area.nextElementSibling.hidden = !on;
      return;
    }
    if (pick) choose(pick.dataset.resort); else if (e.target.closest("[data-back]")) choose();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) choose(); });
  return { open() { input.value = ""; list(); if (matchMedia("(hover: hover) and (pointer: fine)").matches) input.focus({ preventScroll: true }); /* on a phone the keyboard would cover the map */ if (!map) getMap(); } };
}
