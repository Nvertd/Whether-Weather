// A small Cloudflare Worker for what the page can't read itself: https://whether-weather.nvertd.workers.dev. How it is put online: worker/README.md.
// It only reads the addresses in PAGES, never one that a visitor sends. Without it, the page shows these lifts as unknown.
const PAGES = { "/lifts/goryu": "https://www.hakubavalley.com/weather/detail_goryu/" };
const KEEP = 60; // seconds that an answer is shared, so many visitors make one request to the resort

const plain = (html) => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").trim();
/** The lift table of a resort's page on hakubavalley.com: when it was last changed, and each lift with its status and the remark, in Japanese as written there. */
export function lifts(html) {
  const [, day, time] = /id="y-updateDateLift-\d+"[^>]*>\s*(\d{4}\/\d{2}\/\d{2}) (\d{2}:\d{2})/.exec(html) ?? [];
  const table = /<table id="y-lift-table"[\s\S]*?<\/table>/.exec(html)?.[0] ?? "";
  return {
    updatedAt: day ? new Date(`${day.replaceAll("/", "-")}T${time}:00+09:00`).toISOString() : null,
    lifts: [...table.matchAll(/<tr[^>]*>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map(([, name, status, remark]) => ({ name: plain(name), status: plain(status), remark: plain(remark) })),
  };
}

const say = (body, status = 200) => Response.json(body, { status, headers: { "access-control-allow-origin": "*", "cache-control": status === 200 ? `public, max-age=${KEEP}` : "no-store" } });

export default {
  async fetch(request) {
    const from = PAGES[new URL(request.url).pathname];
    if (!from || !["GET", "HEAD"].includes(request.method)) return say({ error: "Not here" }, 404);
    try {
      const res = await fetch(from, { cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": KEEP, "300-599": 0 } }, signal: AbortSignal.timeout(15e3) });
      if (!res.ok) return say({ error: `The resort's page answered ${res.status}` }, 502);
      const found = lifts(await res.text());
      return found.lifts.length ? say({ source: from, ...found }) : say({ error: "The resort's page has no lift table" }, 502);
    } catch (error) { return say({ error: String(error.message ?? error) }, 502); }
  },
};
