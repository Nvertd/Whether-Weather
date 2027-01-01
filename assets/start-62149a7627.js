// The first script of the page. The program of a resort (js/app.js) starts with the resort that opens. The page of resorts needs none of them, so on a first visit,
// or when the page loads again on that page, only the search starts. A picked resort then loads the page anew, in js/app.js too, because everything there is made for one.
import "./taps-22ce17e157.js"; // first, so that it sees a click before the others
import { t } from "./lang-c0a8f30c3c.js";
import { addressOf } from "./address-37e86086b6.js";

if (!window.landing) await import("./app-1ea2474ef0.js"); // the head of page.html knows
else {
  const { startSearch } = await import("./search-e0006a39ba.js"), read = () => { try { return localStorage.getItem("weather:last"); } catch { return null; } };
  const { content: version } = document.querySelector("meta[name=version]"), box = document.getElementById("search");
  if (!version) wordPage((words) => t(words)); // a released page has them written in
  // The first visit starts here, and this page then stays behind the picked resort for the browser's back button.
  if (!history.state?.resorts) try { history.replaceState({ resorts: true, first: true }, "", addressOf()); } catch { /* not allowed in some previews */ }
  let chosen = null; // the resort that the page loads again for
  const search = startSearch(box, (id) => {
    if (!id && !read()) return; // no resort to go back to
    if (id) try { localStorage.setItem("weather:last", id); } catch { return openHere(id); } // private window: loading again would forget the choice
    chosen = id;
    if (!history.state?.first) { history.back(); return; }
    try { history.pushState(null, "", addressOf(id ?? read())); } catch { /* not allowed in some previews */ }
    location.reload();
  });
  /** Opens a resort without loading the page again. */
  const openHere = (id) => { window.picked = id; box.hidden = true; box.replaceWith(box.cloneNode(false)); document.getElementById("page").hidden = false; import("./app-1ea2474ef0.js"); };
  /** Loads the resort of the address: after a choice or the browser's back button, or when someone put another address in. */
  const leave = () => {
    if (history.state?.resorts || window.picked) return;
    if (chosen) try { history.replaceState(null, "", addressOf(chosen)); } catch { /* not allowed in some previews */ } // one comes back to the address of the resort before
    location.reload();
  };
  addEventListener("popstate", leave);
  addEventListener("hashchange", leave);
  if (document.documentElement.dataset.theme === "light") document.querySelector('meta[name="theme-color"]').content = "#e9edf3";
  box.hidden = false;
  document.getElementById("page").hidden = true;
  search.open(Boolean(read()));
  const { keepFiles } = await import("./saving-775796dae0.js"), settled = () => setTimeout(keepFiles, 3000);
  if (document.readyState === "complete") settled(); else addEventListener("load", settled);
}
