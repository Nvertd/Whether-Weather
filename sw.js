// Version 109, made by tools/release.mjs from tools/sw.js.
// Saves this page's own files on the device. tools/release.mjs writes sw.js from tools/sw.js, with the list of files.
// Its address must never change, or a browser that has it would not find the next one.
// - The page itself is asked for fresh each time. The saved one only stands in without a connection, or after a few seconds on a weak one.
// - The files in assets/ have a fingerprint in their names, so a saved one is always the right one.
// - Everything else, such as the weather and the lifts, passes by and is never saved here.
const ON = true, FILES = ["about-518e49ea2f.js","address-37e86086b6.js","ahead-a547d396f7.js","api-1351289f89.js","app-1ea2474ef0.js","areas-dc60645c50.js","bigmoon-040c5d8f29.js","cams-f81838ee62.js","changes-e2fa312c25.js","gelandemap-a160cec304.js","gfx-930e86fcaf.js","hakubavalley-7362ca7030.js","hasuike-037b333572.js","icons-91c7474d6d.js","jma-7a6f6cf9c5.js","lang-c0a8f30c3c.js","lifts-c8eb4d118e.js","liftview-2a3dcdfb3c.js","list-46ace2b07a.js","model-453217b747.js","moon-492f299088.js","moon-aeb1980359.webp","mountain-f1615fcee4.js","net-c49612705a.js","ownpage-c0cb056a75.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-7e208dedc1.js","places-43f5709c4c.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resorts-7a0dedf2b5.js","satellite-de70abf78e.js","saving-775796dae0.js","scales-253d9f60cc.js","search-e0006a39ba.js","shigakogen-765c27056a.js","soon-7c3547072c.js","spread-d0fa998131.js","start-62149a7627.js","style-8cc350d176.css","taps-22ce17e157.js","temperature-4ea5f797fa.js","three-60d70deb82.js","units-f105caccd4.js","wheel-b3f22357da.js","words-667e868d26.js","world-ac48c5b23e.js","worldmap-8987cd2e4b.js","zones-0a0b4f3398.js"], LATER = ["dark-fd91e8f16a.webp","light-f4e4a90b84.webp","model-a0a8c9aad8.json","words-e438424df2.js","resort-cb904d799f.js","dark-a2898bdb29.webp","light-7b3ba464ac.webp","model-5d3237e819.json","words-a2f4faeac3.js","resort-b1951425b5.js","resort-0870e478db.js","dark-d3b35e9fe8.webp","light-97ecfab2f8.webp","model-a0bda01148.json","words-e8641920d1.js","resort-223dafd80e.js","resort-f0684c3b04.js","dark-97d272a012.webp","light-008ee8f414.webp","model-d52d401c49.json","words-973709d11b.js","resort-993f067462.js","dark-04561effe9.webp","light-5b1659683f.webp","words-e8cf74ff35.js","resort-3368ee1fb5.js","dark-24428047f2.webp","light-6a4564c217.webp","model-ebb0de7128.json","words-3e54ea5b36.js","resort-34019ae53c.js","dark-74ec91af92.webp","light-e54c250609.webp","words-dd33506947.js","resort-037090b601.js","dark-2fa1121fb6.webp","light-e77e8e040b.webp","model-ad380b0419.json","words-9fd21bd456.js","resort-726166a51e.js","dark-334cf10a4d.webp","light-a6f4f6c77b.webp","model-0b5b2ec6af.json","words-282337e3d1.js","resort-c4faa958e4.js","dark-8c5543cf20.webp","light-548c540774.webp","model-b0f617229e.json","words-78d608b2e7.js","resort-aaf4eaa0e7.js","dark-a6247e6933.webp","light-09752fc84d.webp","model-7c0d7a9367.json","words-202acdd852.js","resort-b5198b50a9.js","resort-59444b8dbf.js","dark-2073ca01a4.webp","light-c69f99e846.webp","words-dce7032426.js","resort-b9f5bf560f.js","dark-2906a70400.webp","light-c7b5394abe.webp","words-f384c9e3e7.js","resort-01da363b67.js","dark-5bc4c4602a.webp","light-4c716d3152.webp","words-513f2261c9.js","resort-6d7e7a5caa.js","dark-97a8d3698f.webp","light-fb06bac35a.webp","words-e8498e9a25.js","resort-fa5c804872.js","dark-f50673e2f4.webp","light-3c955676be.webp","words-83d5220ce0.js","resort-9276db10ac.js","dark-0c81a6fb35.webp","light-8ded72a797.webp","words-504311e264.js","resort-0e342791de.js","dark-3ed28ab7ef.webp","light-548f7c24bd.webp","model-a2007b8ea2.json","words-5d2f3a3f1c.js","resort-f639538c32.js","resort-24fcb38078.js","dark-f75ebc38c5.webp","light-ebab4dbe57.webp","words-9472b8f12b.js","resort-1ad08a8d9b.js","dark-ff596df5e9.webp","light-bc01d13821.webp","words-fd93159984.js","resort-04a4989f32.js","dark-bad1f3cf99.webp","light-e4d2d285cb.webp","model-5476901e20.json","words-6df138d8b4.js","resort-4cb5baf2a6.js","resort-d3925f1627.js","dark-44f2659176.webp","light-2497e71f2b.webp","words-2bbcee61a5.js","resort-85e1f77619.js","dark-435810d381.webp","light-62bad54325.webp","words-afb73f13ff.js","resort-d82d94f779.js","dark-8542ed9e00.webp","light-24f8950b83.webp","words-8397477bac.js","resort-72ee84a985.js","dark-1446d5bebc.webp","light-c591c000ad.webp","words-005ac6ebdd.js","resort-4645233134.js","dark-6a92dbf3f6.webp","light-cfbaa25593.webp","words-9c7a913575.js","resort-1b686100ce.js","dark-9d2aea8e7d.webp","light-4f64975f9f.webp","words-c149d2b036.js","resort-ef416a8aac.js","dark-476c2535a2.webp","light-551bfa1e28.webp","words-c6677bc6ec.js","resort-2bcfd2f521.js","dark-80e51c50fb.webp","light-05aa9751ef.webp","model-8cab719e47.json","words-e9faa7fcf4.js","resort-f7302fea14.js","resort-6f5d3c7f73.js","dark-23bfba9a23.webp","light-e702295c3e.webp","words-c2b9e7c6b5.js","resort-4d4e090808.js","dark-ba33c98ebe.webp","light-e13a15e0cc.webp","model-448744dd7b.json","words-6043069a8d.js","resort-bf309400d6.js","dark-9fb577f216.webp","light-b4dc524c0c.webp","model-1d920073ea.json","words-369d39c1fb.js","resort-ef287902a1.js"], OLDER = ["about-518e49ea2f.js","ahead-a547d396f7.js","api-1351289f89.js","app-8a85a85fa3.js","areas-dc60645c50.js","bigmoon-040c5d8f29.js","cams-f81838ee62.js","changes-b59c260cb7.js","dark-04561effe9.webp","dark-0c81a6fb35.webp","dark-1446d5bebc.webp","dark-2073ca01a4.webp","dark-23bfba9a23.webp","dark-24428047f2.webp","dark-2906a70400.webp","dark-2fa1121fb6.webp","dark-334cf10a4d.webp","dark-3ed28ab7ef.webp","dark-435810d381.webp","dark-44f2659176.webp","dark-476c2535a2.webp","dark-5bc4c4602a.webp","dark-6a92dbf3f6.webp","dark-74ec91af92.webp","dark-80e51c50fb.webp","dark-8542ed9e00.webp","dark-8c5543cf20.webp","dark-97a8d3698f.webp","dark-97d272a012.webp","dark-9d2aea8e7d.webp","dark-9fb577f216.webp","dark-a2898bdb29.webp","dark-a6247e6933.webp","dark-ba33c98ebe.webp","dark-bad1f3cf99.webp","dark-d3b35e9fe8.webp","dark-f50673e2f4.webp","dark-f75ebc38c5.webp","dark-fd91e8f16a.webp","dark-ff596df5e9.webp","gelandemap-a160cec304.js","gfx-930e86fcaf.js","hakubavalley-7362ca7030.js","hasuike-037b333572.js","icons-91c7474d6d.js","jma-7a6f6cf9c5.js","lang-c0a8f30c3c.js","lifts-c8eb4d118e.js","liftview-2a3dcdfb3c.js","light-008ee8f414.webp","light-05aa9751ef.webp","light-09752fc84d.webp","light-2497e71f2b.webp","light-24f8950b83.webp","light-3c955676be.webp","light-4c716d3152.webp","light-4f64975f9f.webp","light-548c540774.webp","light-548f7c24bd.webp","light-551bfa1e28.webp","light-5b1659683f.webp","light-62bad54325.webp","light-6a4564c217.webp","light-7b3ba464ac.webp","light-8ded72a797.webp","light-97ecfab2f8.webp","light-a6f4f6c77b.webp","light-b4dc524c0c.webp","light-bc01d13821.webp","light-c591c000ad.webp","light-c69f99e846.webp","light-c7b5394abe.webp","light-cfbaa25593.webp","light-e13a15e0cc.webp","light-e4d2d285cb.webp","light-e54c250609.webp","light-e702295c3e.webp","light-e77e8e040b.webp","light-ebab4dbe57.webp","light-f4e4a90b84.webp","light-fb06bac35a.webp","list-46ace2b07a.js","model-0b5b2ec6af.json","model-1d920073ea.json","model-448744dd7b.json","model-453217b747.js","model-5476901e20.json","model-5d3237e819.json","model-7c0d7a9367.json","model-8cab719e47.json","model-a0a8c9aad8.json","model-a0bda01148.json","model-a2007b8ea2.json","model-ad380b0419.json","model-b0f617229e.json","model-d52d401c49.json","model-ebb0de7128.json","moon-492f299088.js","moon-aeb1980359.webp","mountain-f1615fcee4.js","net-c49612705a.js","ownpage-c0cb056a75.js","pack-a146277cbe.js","pane-46d902dbb2.js","physics-7e208dedc1.js","places-43f5709c4c.js","red-hat-display-f7a7830b81.woff2","relief-21d94c0503.js","resort-01da363b67.js","resort-037090b601.js","resort-04a4989f32.js","resort-0870e478db.js","resort-0e342791de.js","resort-1ad08a8d9b.js","resort-1b686100ce.js","resort-223dafd80e.js","resort-24fcb38078.js","resort-2bcfd2f521.js","resort-3368ee1fb5.js","resort-34019ae53c.js","resort-4645233134.js","resort-4cb5baf2a6.js","resort-4d4e090808.js","resort-59444b8dbf.js","resort-6d7e7a5caa.js","resort-6f5d3c7f73.js","resort-726166a51e.js","resort-72ee84a985.js","resort-85e1f77619.js","resort-9276db10ac.js","resort-993f067462.js","resort-aaf4eaa0e7.js","resort-b1951425b5.js","resort-b5198b50a9.js","resort-b9f5bf560f.js","resort-bf309400d6.js","resort-c4faa958e4.js","resort-cb904d799f.js","resort-d3925f1627.js","resort-d82d94f779.js","resort-ef287902a1.js","resort-ef416a8aac.js","resort-f0684c3b04.js","resort-f639538c32.js","resort-f7302fea14.js","resort-fa5c804872.js","resorts-7a0dedf2b5.js","satellite-de70abf78e.js","saving-775796dae0.js","scales-253d9f60cc.js","search-e0006a39ba.js","shigakogen-765c27056a.js","soon-7c3547072c.js","spread-d0fa998131.js","start-90e78e1fc3.js","style-8cc350d176.css","taps-22ce17e157.js","temperature-4ea5f797fa.js","three-60d70deb82.js","units-f105caccd4.js","wheel-b3f22357da.js","words-005ac6ebdd.js","words-202acdd852.js","words-282337e3d1.js","words-2bbcee61a5.js","words-369d39c1fb.js","words-3e54ea5b36.js","words-504311e264.js","words-513f2261c9.js","words-5d2f3a3f1c.js","words-6043069a8d.js","words-667e868d26.js","words-6df138d8b4.js","words-78d608b2e7.js","words-8397477bac.js","words-83d5220ce0.js","words-9472b8f12b.js","words-973709d11b.js","words-9c7a913575.js","words-9fd21bd456.js","words-a2f4faeac3.js","words-afb73f13ff.js","words-c149d2b036.js","words-c2b9e7c6b5.js","words-c6677bc6ec.js","words-dce7032426.js","words-dd33506947.js","words-e438424df2.js","words-e8498e9a25.js","words-e8641920d1.js","words-e8cf74ff35.js","words-e9faa7fcf4.js","words-f384c9e3e7.js","words-fd93159984.js","world-ac48c5b23e.js","worldmap-8987cd2e4b.js","zones-0a0b4f3398.js"]; // this release, what of it is only saved once it is asked for, and the one before it, which an open page may still use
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
