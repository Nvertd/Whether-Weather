// Loads the resorts that a search will most likely end at, before one is picked. The files then wait in the browser, and the weather where js/api.js keeps it.
// Each resort's weather counts toward the free daily limit of Open-Meteo, so this waits until the typing pauses and only helps when few resorts are left.
import { openResort } from "./resorts-7a0dedf2b5.js";
import { loadForecast, loadSeason, loadSpread } from "./api-1351289f89.js";

export const MOST = 3; // resorts: with more of them left, none is likely enough
const PAUSE = 500; // ms without a key

let wanted = "", timer = 0, running = null;
const done = new Set(); // ids that have loaded completely
/** Takes what is likely now, the best first, and stops what no longer is. An empty list stops everything. */
export function loadAhead(ids) {
  const next = ids.length <= MOST && !navigator.connection?.saveData ? ids : [];
  if (next.join() === wanted) return;
  wanted = next.join();
  clearTimeout(timer);
  running?.abort();
  running = null;
  if (next.length) timer = setTimeout(async () => {
    const { signal } = running = new AbortController();
    for (const id of next) if (!done.has(id) && !signal.aborted) await load(id, signal).then(() => done.add(id), () => {}); // one after the other, so that the best one doesn't have to share. One that fails loads when it opens
  }, PAUSE);
}
async function load(id, signal) {
  const resort = await openResort(id); // a few kB
  if (signal.aborted) return;
  const file = async (url) => { if (url && !url.startsWith("data:")) await (await fetch(url, { signal })).arrayBuffer(); };
  await Promise.all([
    loadForecast(resort, { signal }), loadSeason(resort, signal), loadSpread(resort, signal).catch(() => {}),
    file(resort.pictures?.[document.documentElement.dataset.theme === "light" ? "light" : "dark"]).then(() => file(resort.model)),
  ]);
}
