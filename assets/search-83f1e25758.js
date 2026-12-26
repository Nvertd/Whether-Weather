// The page that finds a resort. It covers the rest of the page while it is open.
import { t } from "./lang-7834c5b664.js";
import { RESORTS } from "./resorts-16d812bcb5.js";
import { placeWords } from "./places-5d5e64baf6.js";
import { SOON } from "./soon-c957ea9e7f.js";
import { areaOf, findResorts, markMatches, oneArea, shared } from "./areas-465331c7f0.js";
import { icon } from "./icons-97d2d602d4.js";
import { pane } from "./pane-46d902dbb2.js";
import { loadAhead } from "./ahead-55eefea263.js";

const KEY = "weather:pins"; // the English names of the pinned resorts, first pinned first
const readPins = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { return []; } };

/** Fills `box` with the search page. `choose` gets the id of a picked resort, or nothing to go back. */
export function startSearch(box, choose) {
  box.innerHTML = `<div class="searchtop"><button class="iconbtn" data-back aria-label="${t("Back")}">${icon("back")}</button><h1>${t("Resorts")}</h1></div>
    <label class="searchbox">${icon("search")}<span class="sr">${t("Search resorts")}</span><input type="search" placeholder="${t("Search by name or place")}" autocomplete="off" spellcheck="false" enterkeyhint="search"><button class="wipe" aria-label="${t("Clear the search")}">${icon("close")}</button></label>
    <div class="worldmap" role="group" aria-label="${t("Map of the resorts")}"></div>
    <div class="found" aria-live="polite"></div>`;
  let map = null; // comes the first time that the page opens, because its coasts are a large file
  const getMap = async () => {
    try {
      const { startMap } = await import("./worldmap-00f4b046ce.js");
      map ??= startMap(box.querySelector(".worldmap"), all);
      list();
    } catch (error) { console.warn(error); } // the list works without it
  };
  const input = box.querySelector("input"), found = box.querySelector(".found");
  const all = [...RESORTS, ...SOON], single = all.map((r) => ({ ...r, linked: null })); // `single`: without those that only come along because they are linked
  const names = (name, place, more = "") => { const [a, b] = markMatches(input.value, name, place); return `<span><b>${a}</b><small>${b}${more}</small></span>`; };
  let pins = readPins();
  /** A resort's row. `next` is the row below it: a link joins the two when one can ski between them. */
  const entry = (r, _, next) => `<li class="row">${r.linked && r.linked === next?.linked ? `<i class="link" title="${t("Linked: you can ski between them")}">${icon("link")}<span class="sr">${t("Linked with {resort}", { resort: next.name })}</span></i>` : ""}${r.id ? `<button class="place" data-resort="${r.id}">${names(r.name, placeWords(r.place))}${icon("chevron", "go")}</button>` : `<div class="place soon">${names(r.name, placeWords(r.place))}<em>${t("Not available yet")}</em></div>`}
    <button class="pin" data-pin="${r.key}" aria-pressed="${pins.includes(r.key)}" aria-label="${t("Pin {resort}", { resort: r.name })}">${icon("pin")}</button></li>`;
  let open; // the names of the areas that are unfolded
  /** An area with its resorts under it. It folds and unfolds. */
  const areaEntry = (name, members, n) => `<li><button class="place area" data-area="${name}" aria-expanded="${open.has(name)}" aria-controls="area${n}">${names(name, placeWords(shared(areaOf(members[0], all).map((r) => r.place))), t(", {n} resorts", { n: areaOf(members[0], all).length }))}${icon("chevron", "chev")}</button>
    <ul id="area${n}" ${open.has(name) ? "" : "hidden"}>${members.map((r, i) => entry(r, i, members[i + 1])).join("")}</ul></li>`;
  const asking = () => Boolean(input.value.trim());
  function list() {
    const hits = findResorts(input.value, all), asked = asking();
    open = new Set((asked ? hits : RESORTS).map((r) => r.area)); // a search unfolds what it finds. Without one, only areas with a resort that can be opened are unfolded
    write(hits);
    const area = asked && oneArea(hits, all);
    map?.show(area || hits, asked, hits);
    loadAhead(asked ? findResorts(input.value, single).filter((r) => r.id).map((r) => r.id) : []);
  }
  /** Writes the list. The pinned resorts stand above it, but not above the results of a search. */
  function write(hits) {
    const done = new Set(), pinned = asking() ? [] : pins.map((name) => all.find((r) => r.key === name)).filter(Boolean);
    const items = hits.map((r, n) => {
      if (!areaOf(r, all)) return entry(r);
      if (done.has(r.area)) return "";
      done.add(r.area);
      return areaEntry(r.area, hits.filter((o) => o.area === r.area), n);
    });
    found.innerHTML = (pinned.length ? `<h2>${t("Pinned")}</h2><ul class="card pinned">${pinned.map((r) => entry(r)).join("")}</ul><h2>${t("All resorts")}</h2>` : "") + (hits.length ? `<ul class="card">${items.join("")}</ul>` : `<p class="notice">${t("No resort matches your search.")}</p>`);
  }
  /** Pins a resort or takes the pin out. The row under the finger stays where it is. */
  function pin(button) {
    const name = button.dataset.pin, above = Boolean(button.closest(".pinned")), y = button.getBoundingClientRect().y;
    pins = pins.includes(name) ? pins.filter((p) => p !== name) : [...pins, name];
    try { localStorage.setItem(KEY, JSON.stringify(pins)); } catch { /* private window */ }
    write(findResorts(input.value, all));
    if (above) { (found.querySelector(".pinned [data-pin]") ?? input).focus({ preventScroll: true }); return; }
    const same = [...found.querySelectorAll("[data-pin]")].filter((b) => b.dataset.pin === name).at(-1);
    pane().scrollTop += same.getBoundingClientRect().y - y;
    same.focus({ preventScroll: true });
  }
  const fine = matchMedia("(hover: hover) and (pointer: fine)"), wideEnough = matchMedia("(min-width: 900px)");
  /** On a phone the search box goes to the top of the screen, so that the map and the results have the room above the keyboard. */
  function toTop() {
    if (fine.matches || wideEnough.matches) return;
    box.classList.add("typing"); // makes room under a short list
    const label = input.parentElement, by = label.getBoundingClientRect().top - parseFloat(getComputedStyle(label).scrollMarginTop);
    if (Math.abs(by) > 1) pane().scrollTop += by;
  }
  input.addEventListener("focus", () => {
    toTop();
    visualViewport?.addEventListener("resize", () => { if (document.activeElement === input) toTop(); }, { once: true }); // the keyboard has come up
  });
  input.addEventListener("blur", () => { if (!input.value) box.classList.remove("typing"); });
  input.addEventListener("input", () => { list(); toTop(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") found.querySelector("[data-resort]")?.click();
  });
  box.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-resort]"), area = e.target.closest("[data-area]"), pinned = e.target.closest("[data-pin]");
    if (e.target.closest(".wipe")) { if (input.value) { input.value = ""; list(); } input.focus({ preventScroll: true }); return; }
    if (pinned) return pin(pinned);
    if (area) {
      const on = area.getAttribute("aria-expanded") !== "true";
      area.setAttribute("aria-expanded", on);
      area.nextElementSibling.hidden = !on;
      open[on ? "add" : "delete"](area.dataset.area);
      return;
    }
    if (pick) choose(pick.dataset.resort); else if (e.target.closest("[data-back]")) { loadAhead([]); choose(); }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) choose(); });
  return { /** `back`: there is a resort to go back to. */ open(back) { box.querySelector("[data-back]").hidden = !back; input.value = ""; box.classList.remove("typing"); pins = readPins(); list(); if (fine.matches) input.focus({ preventScroll: true }); /* on a phone the keyboard would cover the map */ if (!map) getMap(); } };
}
