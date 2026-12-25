// Version 100, made by tools/release.mjs from tools/sw.js.
// Saves this page's own files on the device. tools/release.mjs writes sw.js from tools/sw.js, with the list of files.
// Its address must never change, or a browser that has it would not find the next one.
// - The page itself is asked for fresh each time. The saved one only stands in without a connection, or after a few seconds on a weak one.
// - The files in assets/ have a fingerprint in their names, so a saved one is always the right one.
// - Everything else, such as the weather and the lifts, passes by and is never saved here.
const ON = true, FILES = ["about-73acc061c9.js","api-3e768d0b31.js","app-939fe86c03.js","areas-e61bd74107.js","bigmoon-040c5d8f29.js","cams-2b0da6653b.js","changes-c8a5671c43.js","dark-fd91e8f16a.webp","gelandemap-9daf5a5f66.js","gfx-97a1ec4d07.js","icons-18a56623e7.js","jma-44efc0a9c3.js","lang-fd9ff0ddb3.js","lifts-c27cc565dc.js","liftview-0bec33eb91.js","light-f4e4a90b84.webp","model-8ba424670c.js","model-a0a8c9aad8.json","moon-492f299088.js","moon-aeb1980359.webp","mountain-4c3dce9df9.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-b70c3af571.js","places-abb8d613ea.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-0870e478db.js","resort-114358044c.js","resort-1776637e6b.js","resort-24fcb38078.js","resort-27153bfdce.js","resort-2ceed64b4e.js","resort-30d0c53d21.js","resort-321fbb414b.js","resort-5161f71f65.js","resort-59444b8dbf.js","resort-5e5cd0a358.js","resort-5f6545fec5.js","resort-6230ef8226.js","resort-70d7915bce.js","resort-9e92fbd5f4.js","resort-a349b86d62.js","resort-b55d48292f.js","resort-c4aecdf793.js","resort-c7291196e0.js","resort-cb904d799f.js","resort-d3925f1627.js","resort-d6061053b9.js","resort-d65f3440fa.js","resort-d91eca3277.js","resort-dc61b7716b.js","resort-dc88e3b277.js","resort-dd17e19e3b.js","resort-dd433a3de5.js","resort-de95d92637.js","resort-f0684c3b04.js","resort-fb2482a2d6.js","resort-fc13d0343b.js","resort-fd8d5bf1d4.js","resorts-84e4b593eb.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-0d94b35275.js","search-4ebd3eb153.js","shigakogen-94901180bc.js","soon-b59ec3774b.js","spread-d0fa998131.js","style-8cc350d176.css","taps-22ce17e157.js","temperature-016e3312ae.js","three-60d70deb82.js","units-ff9d364d29.js","wheel-b3f22357da.js","words-005ac6ebdd.js","words-202acdd852.js","words-282337e3d1.js","words-2bbcee61a5.js","words-3e54ea5b36.js","words-4ce94f082b.js","words-504311e264.js","words-513f2261c9.js","words-5d2f3a3f1c.js","words-6df138d8b4.js","words-78d608b2e7.js","words-8397477bac.js","words-83d5220ce0.js","words-9472b8f12b.js","words-973709d11b.js","words-9c7a913575.js","words-9fd21bd456.js","words-a2f4faeac3.js","words-afb73f13ff.js","words-c149d2b036.js","words-c6677bc6ec.js","words-dce7032426.js","words-dd33506947.js","words-e438424df2.js","words-e8498e9a25.js","words-e8641920d1.js","words-e8cf74ff35.js","words-f384c9e3e7.js","words-fd93159984.js","world-ac48c5b23e.js","worldmap-12f13c786e.js","zones-0a0b4f3398.js"], LATER = ["dark-a2898bdb29.webp","light-7b3ba464ac.webp","model-5d3237e819.json","dark-d3b35e9fe8.webp","light-97ecfab2f8.webp","model-a0bda01148.json","dark-97d272a012.webp","light-008ee8f414.webp","model-d52d401c49.json","dark-04561effe9.webp","light-5b1659683f.webp","dark-24428047f2.webp","light-6a4564c217.webp","model-ebb0de7128.json","dark-74ec91af92.webp","light-e54c250609.webp","dark-2fa1121fb6.webp","light-e77e8e040b.webp","model-ad380b0419.json","dark-334cf10a4d.webp","light-a6f4f6c77b.webp","model-0b5b2ec6af.json","dark-8c5543cf20.webp","light-548c540774.webp","model-b0f617229e.json","dark-a6247e6933.webp","light-09752fc84d.webp","model-7c0d7a9367.json","dark-2073ca01a4.webp","light-c69f99e846.webp","dark-2906a70400.webp","light-c7b5394abe.webp","dark-5bc4c4602a.webp","light-4c716d3152.webp","dark-97a8d3698f.webp","light-fb06bac35a.webp","dark-f50673e2f4.webp","light-3c955676be.webp","dark-0c81a6fb35.webp","light-8ded72a797.webp","dark-3ed28ab7ef.webp","light-548f7c24bd.webp","model-a2007b8ea2.json","dark-f75ebc38c5.webp","light-ebab4dbe57.webp","dark-ff596df5e9.webp","light-bc01d13821.webp","dark-bad1f3cf99.webp","light-e4d2d285cb.webp","model-5476901e20.json","dark-44f2659176.webp","light-2497e71f2b.webp","dark-435810d381.webp","light-62bad54325.webp","dark-8542ed9e00.webp","light-24f8950b83.webp","dark-1446d5bebc.webp","light-c591c000ad.webp","dark-6a92dbf3f6.webp","light-cfbaa25593.webp","dark-9d2aea8e7d.webp","light-4f64975f9f.webp","dark-476c2535a2.webp","light-551bfa1e28.webp"], OLDER = ["about-73acc061c9.js","api-3e768d0b31.js","app-21fa8a737a.js","areas-61e9432d82.js","bigmoon-040c5d8f29.js","cams-2b0da6653b.js","changes-a39155d6bc.js","dark-0219c5b301.webp","dark-09bfd7fdc1.webp","dark-0a218f71c2.webp","dark-27e397d25f.webp","dark-3364e5cc00.webp","dark-454e9eaa80.webp","dark-5c10549736.webp","dark-5d5e445c8f.webp","dark-5f0d5939b5.webp","dark-63bc6a9e3b.webp","dark-641594e32f.webp","dark-659a3879b1.webp","dark-6786f233fc.webp","dark-75a9719577.webp","dark-760450f4a3.webp","dark-8b22a80466.webp","dark-8bde70cf01.webp","dark-94085942f6.webp","dark-9d10a56355.webp","dark-a49ab81225.webp","dark-b249e083eb.webp","dark-b53a12cac6.webp","dark-b63bf58dbd.webp","dark-b8287cfdb8.webp","dark-e4f58f7690.webp","dark-ec7298ca29.webp","dark-ee67780d96.webp","dark-fd91e8f16a.webp","gelandemap-9daf5a5f66.js","gfx-97a1ec4d07.js","icons-18a56623e7.js","jma-44efc0a9c3.js","lang-fd9ff0ddb3.js","lifts-c27cc565dc.js","liftview-0bec33eb91.js","light-0a394bf136.webp","light-1c1a169355.webp","light-312b5625f9.webp","light-545de54363.webp","light-5872326b2d.webp","light-834e62b57c.webp","light-8943add486.webp","light-90a2334c0b.webp","light-9b704d4850.webp","light-9d58a3bbfd.webp","light-a7769bd8fa.webp","light-afa9ff9d23.webp","light-afcdfd4ca6.webp","light-b0005352b5.webp","light-b82c6a8b93.webp","light-c447445d7e.webp","light-cc27f6b61e.webp","light-cedb8ddece.webp","light-d2d10b313e.webp","light-d634abe543.webp","light-d9b54abfbc.webp","light-da646e7f16.webp","light-e49216185c.webp","light-e59da90bc4.webp","light-e9ad7c1d30.webp","light-ebbac6fcad.webp","light-f4e4a90b84.webp","light-ff4e8c32c8.webp","model-0b5b2ec6af.json","model-5476901e20.json","model-5d3237e819.json","model-7c0d7a9367.json","model-8ba424670c.js","model-a0a8c9aad8.json","model-a0bda01148.json","model-a2007b8ea2.json","model-ad380b0419.json","model-b0f617229e.json","model-d52d401c49.json","model-ebb0de7128.json","moon-492f299088.js","moon-aeb1980359.webp","mountain-137adecd33.js","net-f1c935bf72.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-b70c3af571.js","places-abb8d613ea.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-048ac2752d.js","resort-07eed22ce1.js","resort-0fd2e16a89.js","resort-25dfc91b41.js","resort-25f0fe49ee.js","resort-266ff12637.js","resort-39eacb3bd6.js","resort-43939c851a.js","resort-46d2185028.js","resort-5cb5435f47.js","resort-8066623b41.js","resort-8502ef2474.js","resort-8653ae3cc5.js","resort-86c478831e.js","resort-8c40564f00.js","resort-8edcb4832e.js","resort-9144656f67.js","resort-959fc7a3c1.js","resort-a85cc8144c.js","resort-b3d7668171.js","resort-b58f0d28c3.js","resort-b7685d16a4.js","resort-c3418116e3.js","resort-c604b1239e.js","resort-cb904d799f.js","resort-cfe3639c5e.js","resort-d636bbc786.js","resort-d64e6c6ec6.js","resort-dd34d64f47.js","resort-e6bebeb6e4.js","resort-f00cc10e61.js","resort-f0a15048d5.js","resort-fdb313efc2.js","resorts-22bd797c37.js","satellite-de70abf78e.js","saving-ab4c956d64.js","scales-0d94b35275.js","search-a4d405b58d.js","shigakogen-94901180bc.js","soon-b59ec3774b.js","spread-d0fa998131.js","style-93415a22e9.css","taps-22ce17e157.js","temperature-016e3312ae.js","three-60d70deb82.js","units-ff9d364d29.js","wheel-b3f22357da.js","words-005ac6ebdd.js","words-202acdd852.js","words-282337e3d1.js","words-2bbcee61a5.js","words-3e54ea5b36.js","words-4ce94f082b.js","words-504311e264.js","words-513f2261c9.js","words-5d2f3a3f1c.js","words-6df138d8b4.js","words-78d608b2e7.js","words-8397477bac.js","words-83d5220ce0.js","words-9472b8f12b.js","words-973709d11b.js","words-9c7a913575.js","words-9fd21bd456.js","words-a2f4faeac3.js","words-afb73f13ff.js","words-c149d2b036.js","words-c6677bc6ec.js","words-dce7032426.js","words-dd33506947.js","words-e438424df2.js","words-e8498e9a25.js","words-e8641920d1.js","words-e8cf74ff35.js","words-f384c9e3e7.js","words-fd93159984.js","world-ac48c5b23e.js","worldmap-7588c8cd58.js","zones-0a0b4f3398.js"]; // this release, what of it is only saved once it is asked for, and the one before it, which an open page may still use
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
