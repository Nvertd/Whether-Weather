// Version 95, made by tools/release.mjs from tools/sw.js.
// Saves this page's own files on the device. tools/release.mjs writes sw.js from tools/sw.js, with the list of files.
// Its address must never change, or a browser that has it would not find the next one.
// - The page itself is asked for fresh each time. The saved one only stands in without a connection, or after a few seconds on a weak one.
// - The files in assets/ have a fingerprint in their names, so a saved one is always the right one.
// - Everything else, such as the weather and the lifts, passes by and is never saved here.
const ON = true, FILES = ["about-b216331eec.js","api-dfaa6cbcac.js","app-44d0e647e3.js","areas-30c796ec40.js","bigmoon-040c5d8f29.js","cams-e4720139e6.js","changes-6d808fa6cf.js","dark-fd91e8f16a.webp","gelandemap-66c4cf883d.js","gfx-8ea3602fc9.js","icons-af728f6ca7.js","jma-006a6e7c05.js","lifts-c7a5a354ff.js","liftview-d82ec4707b.js","light-f4e4a90b84.webp","model-a0a8c9aad8.json","model-b0ceb1bd77.js","moon-492f299088.js","moon-aeb1980359.webp","mountain-614dc4687b.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-03ef0e6433.js","resort-0e923dce32.js","resort-0eb5fc1aa6.js","resort-160533d703.js","resort-1936a25872.js","resort-1a92649863.js","resort-1fc00435ef.js","resort-35eaf6ed8f.js","resort-36dcc3a3c6.js","resort-438faad0af.js","resort-48851574cb.js","resort-4a0d434247.js","resort-4ad4a11218.js","resort-4b92308711.js","resort-5212c892c4.js","resort-52de323058.js","resort-5f01cd4e6a.js","resort-5f4f4e5345.js","resort-644ba58e26.js","resort-67a154ef13.js","resort-867b7dbcc0.js","resort-8863b37b52.js","resort-8f52fb6202.js","resort-94ad4f6558.js","resort-a22f522842.js","resort-a32b53fa4f.js","resort-bd521c3d76.js","resort-cb0007631e.js","resort-cc01c2e565.js","resort-d44cb54a5d.js","resort-d44f40d27c.js","resort-ebbc4474b8.js","resort-f68618fd8e.js","resorts-6b64a51a04.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-25b3f8b29d.js","soon-1b7aabac0b.js","spread-d0fa998131.js","style-07a18a3a18.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-fd1e89d506.js","zones-0a0b4f3398.js"], LATER = ["dark-adb6dacb75.webp","light-f4779a2a06.webp","model-5d3237e819.json","dark-08d73e5b63.webp","light-25dcb262c8.webp","model-a0bda01148.json","dark-bb93a5aeb1.webp","light-ca47faa18a.webp","model-d52d401c49.json","dark-e164b4439b.webp","light-3c3dfa4dc2.webp","dark-ce499f9229.webp","light-9cb67c998c.webp","model-ebb0de7128.json","dark-f46af80cca.webp","light-581c54e156.webp","dark-10b34aa8e9.webp","light-79133d246f.webp","model-ad380b0419.json","dark-91685df7bc.webp","light-181b0980c8.webp","model-0b5b2ec6af.json","dark-ae4f1e8e0f.webp","light-7bc416daef.webp","model-b0f617229e.json","dark-a453b84b3d.webp","light-f36f0e12a5.webp","model-7c0d7a9367.json","dark-66303e2591.webp","light-45bffd9fee.webp","dark-1f0bd4df37.webp","light-6bfd377aa5.webp","dark-0caa12e59f.webp","light-8f79b8db2e.webp","dark-d3185cfcaf.webp","light-95ac5cb72a.webp","dark-b1d572eb18.webp","light-812600e4a0.webp","dark-d2f353f8c8.webp","light-eae4d0746d.webp","dark-09e907a686.webp","light-7b2570dc83.webp","model-a2007b8ea2.json","dark-f91912c711.webp","light-f23f56adc2.webp","dark-1d06288a98.webp","light-62590cf99e.webp","dark-6e62d6b351.webp","light-fb14b5377b.webp","model-5476901e20.json","dark-69702e0c3b.webp","light-6ed4d4d114.webp","dark-9ec69c67f9.webp","light-ceaf691fd5.webp","dark-8d539cb47a.webp","light-9160629edc.webp","dark-b17f1242c7.webp","light-852934fc99.webp","dark-0fc5adcca9.webp","light-11980f45b4.webp","dark-9878a72840.webp","light-3d9c5d035a.webp","dark-d2af7e8bba.webp","light-299705273e.webp"], OLDER = ["about-b216331eec.js","api-dfaa6cbcac.js","app-5385a4821e.js","areas-fa9f08ea14.js","bigmoon-040c5d8f29.js","cams-b63f1865ac.js","changes-63f4e47506.js","dark-10b34aa8e9.webp","dark-488a4ce497.webp","dark-4cc8e3612b.webp","dark-65cb62099e.webp","dark-7db73ddb40.webp","dark-91685df7bc.webp","dark-ae4f1e8e0f.webp","dark-bb93a5aeb1.webp","dark-ce499f9229.webp","dark-f77ff21b59.webp","dark-fd91e8f16a.webp","gelandemap-66c4cf883d.js","gfx-8ea3602fc9.js","icons-6cc3d01fb8.js","jma-006a6e7c05.js","lifts-c7a5a354ff.js","liftview-fd71f89af4.js","light-162d87b317.webp","light-181b0980c8.webp","light-35d582b9a3.webp","light-575dede929.webp","light-79133d246f.webp","light-7bc416daef.webp","light-8ab37bfab1.webp","light-9cb67c998c.webp","light-b5bc2bcc83.webp","light-ca47faa18a.webp","light-f4e4a90b84.webp","model-0b5b2ec6af.json","model-5476901e20.json","model-5d3237e819.json","model-7c0d7a9367.json","model-a0a8c9aad8.json","model-a0bda01148.json","model-a2007b8ea2.json","model-ad380b0419.json","model-b0ceb1bd77.js","model-b0f617229e.json","model-d52d401c49.json","model-ebb0de7128.json","moon-492f299088.js","moon-aeb1980359.webp","mountain-00f08a3c88.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-001852987f.js","resort-011c0d9dcf.js","resort-0ce2c7e8e2.js","resort-1f1a8e566f.js","resort-209ce0d121.js","resort-26c28e337f.js","resort-37da050ce0.js","resort-39ba15e878.js","resort-3f0a2db7ce.js","resort-4700fc07f2.js","resort-4757abe4a1.js","resort-48cf6ec7db.js","resort-52de323058.js","resort-57676b9a9a.js","resort-5f4f4e5345.js","resort-67a154ef13.js","resort-791c92cf4f.js","resort-7c437465c1.js","resort-7d404bcc0b.js","resort-867b7dbcc0.js","resort-88f13c9b08.js","resort-91039d6cb3.js","resort-9eaeca71ba.js","resort-9fc6c7df7a.js","resort-a0a51b5d4e.js","resort-a8fda3f657.js","resort-ab4e6aec1b.js","resort-ccce1f1158.js","resort-d44cb54a5d.js","resort-d5c52ad1ec.js","resort-e1b1f25249.js","resort-ebbc4474b8.js","resort-edb5b7d0a6.js","resorts-fd0c73acfb.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-cfb3d05aef.js","soon-1b7aabac0b.js","spread-d0fa998131.js","style-2fd721224e.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-9003a08aac.js","zones-0a0b4f3398.js"]; // this release, what of it is only saved once it is asked for, and the one before it, which an open page may still use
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
