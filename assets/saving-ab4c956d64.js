// Keeps the page's own files on the device, so that the next visit doesn't download them again. sw.js does the work.
// Only the published page asks for it: tools/release.mjs writes "on" or "off" into its <meta name="saving">.
const ours = (name) => name.startsWith("whether-weather:"); // other pages on this address have their own

export async function keepFiles() {
  const wish = document.querySelector('meta[name="saving"]')?.content;
  if (!wish || !("serviceWorker" in navigator)) return; // a page opened as a file, or while working on it
  try {
    if (wish === "on") { await navigator.serviceWorker.register("sw.js"); return; }
    const here = new URL("./", location.href).href;
    for (const r of await navigator.serviceWorker.getRegistrations()) if (r.scope === here) await r.unregister();
    for (const name of await caches.keys()) if (ours(name)) await caches.delete(name);
  } catch (error) { console.warn(error); } // full or blocked: the page works without it
}
