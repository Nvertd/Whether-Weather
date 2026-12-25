// The first script of the page. The program of a resort (js/app.js) starts with the resort that opens. The page of resorts needs none of them, so on a first visit,
// or when the page loads again on that page, only the search starts. A picked resort then loads the page anew, in js/app.js too, because everything there is made for one.
import "./taps-22ce17e157.js"; // first, so that it sees a click before the others
import { t } from "./lang-d6b02be5de.js";

if (!window.landing) await import("./app-fbb4f5e929.js"); // the head of page.html knows
else {
  const { startSearch } = await import("./search-d1a07b3001.js"), read = () => { try { return localStorage.getItem("weather:last"); } catch { return null; } };
  const { content: version } = document.querySelector("meta[name=version]"), box = document.getElementById("search");
  if (!version) wordPage((words) => t(words)); // a released page has them written in
  // The first visit starts here, and this page then stays behind the picked resort for the browser's back button.
  if (!history.state?.resorts) try { history.replaceState({ resorts: true, first: true }, "", location.pathname + location.search); } catch { /* not allowed in some previews */ }
  const search = startSearch(box, (id) => {
    if (!id && !read()) return; // no resort to go back to
    if (id) try { localStorage.setItem("weather:last", id); } catch { return openHere(id); } // private window: loading again would forget the choice
    if (!history.state?.first) { history.back(); return; }
    try { history.pushState(null, "", location.pathname + location.search); } catch { /* not allowed in some previews */ }
    location.reload();
  });
  /** Opens a resort without loading the page again. */
  const openHere = (id) => { window.picked = id; box.hidden = true; box.replaceWith(box.cloneNode(false)); document.getElementById("page").hidden = false; import("./app-fbb4f5e929.js"); };
  addEventListener("popstate", () => { if (!history.state?.resorts && !window.picked) location.reload(); });
  if (document.documentElement.dataset.theme === "light") document.querySelector('meta[name="theme-color"]').content = "#e9edf3";
  box.hidden = false;
  document.getElementById("page").hidden = true;
  search.open(Boolean(read()));
  const { keepFiles } = await import("./saving-775796dae0.js"), settled = () => setTimeout(keepFiles, 3000);
  if (document.readyState === "complete") settled(); else addEventListener("load", settled);
}
