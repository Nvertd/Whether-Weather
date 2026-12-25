// Version 94, made by tools/release.mjs from tools/sw.js.
// Saves this page's own files on the device. tools/release.mjs writes sw.js from tools/sw.js, with the list of files.
// Its address must never change, or a browser that has it would not find the next one.
// - The page itself is asked for fresh each time. The saved one only stands in without a connection, or after a few seconds on a weak one.
// - The files in assets/ have a fingerprint in their names, so a saved one is always the right one.
// - Everything else, such as the weather and the lifts, passes by and is never saved here.
const ON = true, FILES = ["about-b216331eec.js","api-dfaa6cbcac.js","app-5385a4821e.js","areas-fa9f08ea14.js","bigmoon-040c5d8f29.js","cams-b63f1865ac.js","changes-63f4e47506.js","dark-fd91e8f16a.webp","gelandemap-66c4cf883d.js","gfx-8ea3602fc9.js","icons-6cc3d01fb8.js","jma-006a6e7c05.js","lifts-c7a5a354ff.js","liftview-fd71f89af4.js","light-f4e4a90b84.webp","model-a0a8c9aad8.json","model-b0ceb1bd77.js","moon-492f299088.js","moon-aeb1980359.webp","mountain-00f08a3c88.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-001852987f.js","resort-011c0d9dcf.js","resort-0ce2c7e8e2.js","resort-1f1a8e566f.js","resort-209ce0d121.js","resort-26c28e337f.js","resort-37da050ce0.js","resort-39ba15e878.js","resort-3f0a2db7ce.js","resort-4700fc07f2.js","resort-4757abe4a1.js","resort-48cf6ec7db.js","resort-52de323058.js","resort-57676b9a9a.js","resort-5f4f4e5345.js","resort-67a154ef13.js","resort-791c92cf4f.js","resort-7c437465c1.js","resort-7d404bcc0b.js","resort-867b7dbcc0.js","resort-88f13c9b08.js","resort-91039d6cb3.js","resort-9eaeca71ba.js","resort-9fc6c7df7a.js","resort-a0a51b5d4e.js","resort-a8fda3f657.js","resort-ab4e6aec1b.js","resort-ccce1f1158.js","resort-d44cb54a5d.js","resort-d5c52ad1ec.js","resort-e1b1f25249.js","resort-ebbc4474b8.js","resort-edb5b7d0a6.js","resorts-fd0c73acfb.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-cfb3d05aef.js","soon-1b7aabac0b.js","spread-d0fa998131.js","style-2fd721224e.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-9003a08aac.js","zones-0a0b4f3398.js"], LATER = ["dark-4cc8e3612b.webp","light-8ab37bfab1.webp","model-5d3237e819.json","dark-f77ff21b59.webp","light-b5bc2bcc83.webp","model-a0bda01148.json","dark-bb93a5aeb1.webp","light-ca47faa18a.webp","model-d52d401c49.json","dark-ce499f9229.webp","light-9cb67c998c.webp","model-ebb0de7128.json","dark-10b34aa8e9.webp","light-79133d246f.webp","model-ad380b0419.json","dark-91685df7bc.webp","light-181b0980c8.webp","model-0b5b2ec6af.json","dark-ae4f1e8e0f.webp","light-7bc416daef.webp","model-b0f617229e.json","dark-7db73ddb40.webp","light-575dede929.webp","model-7c0d7a9367.json","dark-488a4ce497.webp","light-35d582b9a3.webp","model-a2007b8ea2.json","dark-65cb62099e.webp","light-162d87b317.webp","model-5476901e20.json"], OLDER = ["about-b216331eec.js","api-dfaa6cbcac.js","app-42df9191d1.js","areas-edbdf14bc0.js","bigmoon-040c5d8f29.js","cams-ccef35dd8a.js","changes-e6bb93334d.js","dark-5f3b3e2915.webp","dark-ae4f1e8e0f.webp","dark-bb93a5aeb1.webp","dark-e2b7e49a07.webp","dark-fd91e8f16a.webp","gelandemap-66c4cf883d.js","gfx-8ea3602fc9.js","icons-5f0a3edfa0.js","jma-006a6e7c05.js","lifts-c7a5a354ff.js","liftview-76c2ab1cb7.js","light-7bc416daef.webp","light-aa8a8164be.webp","light-ca47faa18a.webp","light-df679cc5fc.webp","light-f4e4a90b84.webp","model-a0a8c9aad8.json","model-ae457dd6c0.json","model-b0ceb1bd77.js","model-b0f617229e.json","model-b1c3bc548a.json","model-d52d401c49.json","moon-492f299088.js","moon-aeb1980359.webp","mountain-a817ded2fd.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-001852987f.js","resort-0324b5e6bc.js","resort-1d21ccb720.js","resort-1f1a8e566f.js","resort-26c28e337f.js","resort-294baeb2c7.js","resort-2bf80d0acd.js","resort-37da050ce0.js","resort-3f0a2db7ce.js","resort-4700fc07f2.js","resort-48cf6ec7db.js","resort-5ad3234bc2.js","resort-5f4f4e5345.js","resort-65958bf1c4.js","resort-67a154ef13.js","resort-791c92cf4f.js","resort-7c437465c1.js","resort-7d404bcc0b.js","resort-7faa0f1214.js","resort-9fc6c7df7a.js","resort-a8fda3f657.js","resort-ab4e6aec1b.js","resort-afb0cd0187.js","resort-cc0bd01418.js","resort-d44cb54a5d.js","resort-d5c52ad1ec.js","resort-edb5b7d0a6.js","resort-f3f09db4be.js","resorts-ce43d48f2a.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-3aedae96c4.js","soon-d41db62308.js","spread-d0fa998131.js","style-d92ca8c10f.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-666faa387a.js","zones-0a0b4f3398.js"]; // this release, what of it is only saved once it is asked for, and the one before it, which an open page may still use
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
