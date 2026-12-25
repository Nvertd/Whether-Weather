// Keeps the page's own files on the device, so that the next visit doesn't download them again. sw.js does the work.
// Only the published page asks for it: tools/release.mjs writes "on" or "off" into its <meta name="saving">.
const ours = (name) => name.startsWith("whether-weather:"); // other pages on this address have their own

export async function keepFiles() {
  const wish = document.querySelector('meta[name="saving"]')?.content;
  if (!wish || !("serviceWorker" in navigator)) return; // a page opened as a file, or while working on it
  try {
    if (wish === "on") { await navigator.serviceWorker.register("sw.js"); await keepOpened(); return; }
    const here = new URL("./", location.href).href;
    for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === here) await r.unregister();
    for (const name of await caches.keys()) if (ours(name)) await caches.delete(name);
  } catch (error) { console.warn(error); } // full or blocked: the page works without it
}
/** The files of the resort that is open are not in the list of sw.js. On a first visit they came before it was there, so they are asked for once more: the browser still has them, and now they get saved. */
async function keepOpened() {
  const { serviceWorker } = navigator;
  await serviceWorker.ready;
  if (!serviceWorker.controller) await new Promise((go) => { serviceWorker.addEventListener("controllerchange", go, { once: true }); setTimeout(go, 5000); });
  if (!serviceWorker.controller) return;
  for (const { name } of performance.getEntriesByType("resource")) if (/\/assets\/(resort|words|dark|light|model)-[^/]+$/.test(name)) await fetch(name).then((res) => res.arrayBuffer()).catch(() => {});
}
