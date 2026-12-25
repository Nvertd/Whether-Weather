// Version 97, made by tools/release.mjs from tools/sw.js.
// Saves this page's own files on the device. tools/release.mjs writes sw.js from tools/sw.js, with the list of files.
// Its address must never change, or a browser that has it would not find the next one.
// - The page itself is asked for fresh each time. The saved one only stands in without a connection, or after a few seconds on a weak one.
// - The files in assets/ have a fingerprint in their names, so a saved one is always the right one.
// - Everything else, such as the weather and the lifts, passes by and is never saved here.
const ON = true, FILES = ["about-b216331eec.js","api-dfaa6cbcac.js","app-f9f28db059.js","areas-5ebcf88ff6.js","bigmoon-040c5d8f29.js","cams-e4720139e6.js","changes-243de9e133.js","dark-fd91e8f16a.webp","gelandemap-ce0b0b1a6b.js","gfx-8ea3602fc9.js","icons-af728f6ca7.js","jma-006a6e7c05.js","lifts-d8b2ee32e1.js","liftview-c6fa4524e7.js","light-f4e4a90b84.webp","model-a0a8c9aad8.json","model-b0ceb1bd77.js","moon-492f299088.js","moon-aeb1980359.webp","mountain-1c30858d65.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-03ef0e6433.js","resort-06b89412b3.js","resort-0d1196ce80.js","resort-1753aa59b6.js","resort-1c043c696b.js","resort-1c5e8e74da.js","resort-1fc00435ef.js","resort-1fcdb93881.js","resort-24bc57b345.js","resort-2a9c62012c.js","resort-2d8eed3612.js","resort-37cc0af7ce.js","resort-3d11bbbc68.js","resort-435451225b.js","resort-440b735bf2.js","resort-4ad4a11218.js","resort-4c49643f7b.js","resort-550807b5b0.js","resort-5a7d16ad35.js","resort-5f3f3170db.js","resort-644ba58e26.js","resort-66987972fd.js","resort-905e657449.js","resort-9dee42c033.js","resort-a9a24e0756.js","resort-b5a39316bf.js","resort-d44cb54a5d.js","resort-d44f40d27c.js","resort-d8af0d4d62.js","resort-e39bf0ba52.js","resort-eb93f58f5a.js","resort-ebc4b94832.js","resort-ec0cd91092.js","resorts-7b0dd5857f.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-5829cfce1d.js","shigakogen-baaef5f69d.js","soon-1b7aabac0b.js","spread-d0fa998131.js","style-5d109ab4da.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-0a0653131a.js","zones-0a0b4f3398.js"], LATER = ["dark-adb6dacb75.webp","light-f4779a2a06.webp","model-5d3237e819.json","dark-08d73e5b63.webp","light-25dcb262c8.webp","model-a0bda01148.json","dark-bb93a5aeb1.webp","light-ca47faa18a.webp","model-d52d401c49.json","dark-e164b4439b.webp","light-3c3dfa4dc2.webp","dark-ce499f9229.webp","light-9cb67c998c.webp","model-ebb0de7128.json","dark-f46af80cca.webp","light-581c54e156.webp","dark-10b34aa8e9.webp","light-79133d246f.webp","model-ad380b0419.json","dark-91685df7bc.webp","light-181b0980c8.webp","model-0b5b2ec6af.json","dark-ae4f1e8e0f.webp","light-7bc416daef.webp","model-b0f617229e.json","dark-a453b84b3d.webp","light-f36f0e12a5.webp","model-7c0d7a9367.json","dark-66303e2591.webp","light-45bffd9fee.webp","dark-1f0bd4df37.webp","light-6bfd377aa5.webp","dark-0caa12e59f.webp","light-8f79b8db2e.webp","dark-d3185cfcaf.webp","light-95ac5cb72a.webp","dark-b1d572eb18.webp","light-812600e4a0.webp","dark-d2f353f8c8.webp","light-eae4d0746d.webp","dark-09e907a686.webp","light-7b2570dc83.webp","model-a2007b8ea2.json","dark-f91912c711.webp","light-f23f56adc2.webp","dark-1d06288a98.webp","light-62590cf99e.webp","dark-6e62d6b351.webp","light-fb14b5377b.webp","model-5476901e20.json","dark-69702e0c3b.webp","light-6ed4d4d114.webp","dark-9ec69c67f9.webp","light-ceaf691fd5.webp","dark-8d539cb47a.webp","light-9160629edc.webp","dark-b17f1242c7.webp","light-852934fc99.webp","dark-0fc5adcca9.webp","light-11980f45b4.webp","dark-9878a72840.webp","light-3d9c5d035a.webp","dark-d2af7e8bba.webp","light-299705273e.webp"], OLDER = ["about-b216331eec.js","api-dfaa6cbcac.js","app-e1f0c665d8.js","areas-5ebcf88ff6.js","bigmoon-040c5d8f29.js","cams-e4720139e6.js","changes-15655f0e79.js","dark-08d73e5b63.webp","dark-09e907a686.webp","dark-0caa12e59f.webp","dark-0fc5adcca9.webp","dark-10b34aa8e9.webp","dark-1d06288a98.webp","dark-1f0bd4df37.webp","dark-66303e2591.webp","dark-69702e0c3b.webp","dark-6e62d6b351.webp","dark-8d539cb47a.webp","dark-91685df7bc.webp","dark-9878a72840.webp","dark-9ec69c67f9.webp","dark-a453b84b3d.webp","dark-adb6dacb75.webp","dark-ae4f1e8e0f.webp","dark-b17f1242c7.webp","dark-b1d572eb18.webp","dark-bb93a5aeb1.webp","dark-ce499f9229.webp","dark-d2af7e8bba.webp","dark-d2f353f8c8.webp","dark-d3185cfcaf.webp","dark-e164b4439b.webp","dark-f46af80cca.webp","dark-f91912c711.webp","dark-fd91e8f16a.webp","gelandemap-ce0b0b1a6b.js","gfx-8ea3602fc9.js","icons-af728f6ca7.js","jma-006a6e7c05.js","lifts-d8b2ee32e1.js","liftview-c6fa4524e7.js","light-11980f45b4.webp","light-181b0980c8.webp","light-25dcb262c8.webp","light-299705273e.webp","light-3c3dfa4dc2.webp","light-3d9c5d035a.webp","light-45bffd9fee.webp","light-581c54e156.webp","light-62590cf99e.webp","light-6bfd377aa5.webp","light-6ed4d4d114.webp","light-79133d246f.webp","light-7b2570dc83.webp","light-7bc416daef.webp","light-812600e4a0.webp","light-852934fc99.webp","light-8f79b8db2e.webp","light-9160629edc.webp","light-95ac5cb72a.webp","light-9cb67c998c.webp","light-ca47faa18a.webp","light-ceaf691fd5.webp","light-eae4d0746d.webp","light-f23f56adc2.webp","light-f36f0e12a5.webp","light-f4779a2a06.webp","light-f4e4a90b84.webp","light-fb14b5377b.webp","model-0b5b2ec6af.json","model-5476901e20.json","model-5d3237e819.json","model-7c0d7a9367.json","model-a0a8c9aad8.json","model-a0bda01148.json","model-a2007b8ea2.json","model-ad380b0419.json","model-b0ceb1bd77.js","model-b0f617229e.json","model-d52d401c49.json","model-ebb0de7128.json","moon-492f299088.js","moon-aeb1980359.webp","mountain-b0afd2466c.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-d10be76b3e.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-03ef0e6433.js","resort-06b89412b3.js","resort-0d1196ce80.js","resort-1753aa59b6.js","resort-1c043c696b.js","resort-1c5e8e74da.js","resort-1fc00435ef.js","resort-1fcdb93881.js","resort-24bc57b345.js","resort-2a9c62012c.js","resort-2d8eed3612.js","resort-37cc0af7ce.js","resort-3d11bbbc68.js","resort-435451225b.js","resort-440b735bf2.js","resort-4ad4a11218.js","resort-4c49643f7b.js","resort-550807b5b0.js","resort-5a7d16ad35.js","resort-5f3f3170db.js","resort-644ba58e26.js","resort-66987972fd.js","resort-905e657449.js","resort-9dee42c033.js","resort-a9a24e0756.js","resort-b5a39316bf.js","resort-d44cb54a5d.js","resort-d44f40d27c.js","resort-d8af0d4d62.js","resort-e39bf0ba52.js","resort-eb93f58f5a.js","resort-ebc4b94832.js","resort-ec0cd91092.js","resorts-7b0dd5857f.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-c15625e41a.js","search-5829cfce1d.js","shigakogen-baaef5f69d.js","soon-1b7aabac0b.js","spread-d0fa998131.js","style-5d109ab4da.css","taps-22ce17e157.js","temperature-cd81f47c1e.js","three-60d70deb82.js","units-1275b4359a.js","wheel-b3f22357da.js","world-ac48c5b23e.js","worldmap-0a0653131a.js","zones-0a0b4f3398.js"]; // this release, what of it is only saved once it is asked for, and the one before it, which an open page may still use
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
