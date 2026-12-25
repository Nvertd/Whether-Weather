// Version 91, made by tools/release.mjs from tools/sw.js.
// Saves this page's own files on the device. tools/release.mjs writes sw.js from tools/sw.js, with the list of files.
// Its address must never change, or a browser that has it would not find the next one.
// - The page itself is asked for fresh each time. The saved one only stands in without a connection, or after a few seconds on a weak one.
// - The files in assets/ have a fingerprint in their names, so a saved one is always the right one.
// - Everything else, such as the weather and the lifts, passes by and is never saved here.
const ON = true, FILES = ["about-b216331eec.js","api-dfaa6cbcac.js","app-99e70f9aff.js","areas-3cdd768ae4.js","bigmoon-040c5d8f29.js","cams-ccef35dd8a.js","changes-ed3337131b.js","dark-fd91e8f16a.webp","gelandemap-66c4cf883d.js","gfx-8ea3602fc9.js","icons-5f0a3edfa0.js","jma-006a6e7c05.js","lifts-c7a5a354ff.js","liftview-76c2ab1cb7.js","light-f4e4a90b84.webp","model-a0a8c9aad8.json","model-b0ceb1bd77.js","moon-492f299088.js","moon-aeb1980359.webp","mountain-5d31c790a5.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-2794f1cb7b.js","resorts-12e84f155a.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-9a0032bb1b.js","soon-e4762bdc03.js","spread-d0fa998131.js","style-d92ca8c10f.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-5f54ccdbdc.js","zones-0a0b4f3398.js"], LATER = [], OLDER = ["api-fde76ae5bd.js","app-6f58512692.js","areas-c710cca543.js","bigmoon-040c5d8f29.js","cams-bed35b7455.js","changes-36ce2870f8.js","gfx-298568a584.js","happo-one-a0a8c9aad8.json","happo-one-fd91e8f16a.webp","happo-one-light-f4e4a90b84.webp","icons-368f9561d5.js","lifts-79c71b9d5a.js","liftview-4b9bc9a907.js","model-a14d9d17c4.js","moon-492f299088.js","moon-aeb1980359.webp","mountain-257d56379f.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resorts-f0a3ff31d4.js","satellite-623de4f8ad.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-9729ccad1f.js","soon-e4762bdc03.js","spread-d0fa998131.js","style-575e9f707a.css","taps-22ce17e157.js","temperature-6f4a04eed0.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-e4a7c390be.js","zones-0a0b4f3398.js"]; // this release, what of it is only saved once it is asked for, and the one before it, which an open page may still use
const NAME = "whether-weather:files", PAGE = new URL("./", self.location).href, ASSETS = `${PAGE}assets/`;
const PATIENCE = 4000; // ms to wait for a fresh page when there is a saved one

self.addEventListener("install", (event) => {
  self.skipWaiting();
  if (!ON) return;
  event.waitUntil((async () => {
    const cache = await caches.open(NAME);
    await Promise.allSettled(FILES.map(async (file) => {
      const url = ASSETS + file;
      if (await cache.match(url)) return;
      const res = await fetch(url); // the browser usually still has it from the page itself
      if (res.ok) await cache.put(url, res);
    }));
    if (!(await cache.match(PAGE))) { const res = await fetch(PAGE); if (res.ok) await cache.put(PAGE, res); }
  })().catch(() => {})); // what is missing is saved when the page asks for it
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    if (!ON) {
      await caches.delete(NAME);
      await self.registration.unregister();
      return;
    }
    const cache = await caches.open(NAME), wanted = new Set([PAGE, ...[...FILES, ...LATER, ...OLDER].map((f) => ASSETS + f)]);
    for (const { url } of await cache.keys()) if (!wanted.has(url)) await cache.delete(url);
    await self.clients.claim();
  })());
});

/** Saves a good answer without holding it up. */
const save = async (cache, url, res) => { try { await cache.put(url, res); } catch { /* the device is full */ } };

async function page(event) {
  const cache = await caches.open(NAME);
  const fresh = fetch(PAGE, { cache: "no-cache" }).then((res) => {
    if (!res.ok) throw new Error(`The page answered ${res.status}`);
    event.waitUntil(save(cache, PAGE, res.clone()));
    return res;
  });
  event.waitUntil(fresh.catch(() => {})); // a late one is still saved for the next visit
  const saved = await cache.match(PAGE);
  if (!saved) return fresh;
  return Promise.race([fresh.catch(() => saved), new Promise((go) => setTimeout(go, PATIENCE, saved))]);
}
async function file(event) {
  const { url } = event.request, cache = await caches.open(NAME), saved = await cache.match(url);
  if (saved) return saved;
  const res = await fetch(event.request);
  if (res.ok) event.waitUntil(save(cache, url, res.clone()));
  return res;
}
self.addEventListener("fetch", (event) => {
  const { request } = event, url = request.url.split(/[?#]/)[0];
  if (!ON || request.method !== "GET") return;
  if (request.mode === "navigate" && (url === PAGE || url === `${PAGE}index.html`)) event.respondWith(page(event));
  else if (url === request.url && url.startsWith(ASSETS) && /-[0-9a-f]{10}\.\w+$/.test(url)) event.respondWith(file(event));
});
