// A small Cloudflare Worker for what the page can't read itself: https://whether-weather.nvertd.workers.dev. How it is put online: worker/README.md.
// It only reads the addresses in PAGES, never one that a visitor sends. Without it, the page shows these lifts as unknown.
const PAGES = {
  "/lifts/goryu": ["https://www.hakubavalley.com/weather/detail_goryu/", lifts],
  "/lifts/madarao-kogen": ["https://www.madarao.jp/ski/conditions", madarao],
  "/lifts/tangram": ["https://www.tangram.jp/ski/ski/lift.php", tangram],
  "/lifts/nozawa-onsen": ["https://nozawaski.com/winter/lift_price/lift_time/", nozawa],
  "/lifts/sapporo-teine": ["https://sapporo-teine.com/snow/lang/en/trailstatus/", teine],
};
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

// The four below read the resorts' own pages. Each lift: its name there, a status in the words of STATUS in js/lifts.js, its hours today, and what the resort adds, in Japanese.
/** The first "8:30～16:30" of a text as { open, close }. */
function hours(text) {
  const [, open, close] = /(\d{1,2}:\d{2})\s*[~～〜-]\s*(\d{1,2}:\d{2})/.exec(text ?? "") ?? [];
  return open ? { open: open.padStart(5, "0"), close: close.padStart(5, "0") } : { open: null, close: null };
}
/** A time in Japan as ISO. Without a year it is the last time that this day came, or tomorrow at most. */
export function moment([month, day, time] = [], year = null, now = Date.now()) {
  if (!time) return null;
  const at = (y) => Date.parse(`${y}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${time.padStart(5, "0")}:00+09:00`), this_ = new Date(now + 9 * 3600e3).getUTCFullYear();
  const ms = at(year ?? (at(this_) > now + 864e5 ? this_ - 1 : this_));
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}
const current = (html) => html.replace(/<!--[\s\S]*?-->/g, ""); // old rows stay in the pages as comments
const KNOWN = new Set(["OPERATING", "OPERATION_SLOWED", "STANDBY", "OPERATION_TEMPORARILY_SUSPENDED", "SUSPENDED", "TODAY_CLOSED"]);
const known = (status) => (KNOWN.has(status) ? status : "UNKNOWN");

/** Madarao: the status is a class on the resort's map, by a number for each lift (where each one is: css/yukiyama.css there), and the hours are in a table by name. */
const MADARAO = { 1404: "第1リフト", 1405: "第2クワッドリフト", 1406: "第3リフト", 1407: "第5リフト", 1408: "スーパークワッドリフト", 1409: "第11リフト", 1410: "第12リフト", 1411: "第13リフト", 1412: "第15リフト" };
export function madarao(page, now) {
  const html = current(page), planned = new Map([...html.matchAll(/<th>([^<]*リフト)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map(([, name, cell]) => [plain(name), plain(cell)]));
  return {
    updatedAt: moment(/発表\s*(\d{1,2})\/(\d{1,2})\s+(\d{1,2}:\d{2})/.exec(html)?.slice(1), null, now),
    lifts: [...html.matchAll(/<div id="lift_(\d+)" class="(\w*)"/g)].filter(([, n]) => MADARAO[n]).map(([, n, status]) => ({ name: MADARAO[n], status: known(status), ...hours(planned.get(MADARAO[n])), remark: "" })),
  };
}
/** Tangram: a list with the length, the hours and a remark in one text. It gives no time, and has one word for "not running" and "finished for today". */
export function tangram(page) {
  const list = /<div class="lift list">[\s\S]*?<div class="course list">/.exec(current(page))?.[0] ?? "";
  return {
    updatedAt: null,
    lifts: [...list.matchAll(/<div class="line (\w*)">\s*<div>([\s\S]*?)<\/div>\s*<div[^>]*>[\s\S]*?<\/div>\s*<div>([\s\S]*?)<\/div>/g)].map(([, status, name, more]) => ({
      name: plain(name).replace(/（.*/, ""), status: status === "TODAY_CLOSED" ? "SUSPENDED" : known(status), ...hours(more), remark: plain(more).replace(/^\s*\d+m/, "").replace(/\d{1,2}:\d{2}\s*[~～〜-]\s*\d{1,2}:\d{2}/, "").replace(/\s+/g, " ").trim(),
    })),
  };
}
/** Nozawa Onsen: a table with ◯ running, △ waiting for the weather or being checked, × not running. */
export function nozawa(page, now) {
  const html = current(page), SIGN = [[/[◯〇○]/, "OPERATING"], [/[△▲]/, "OPERATION_TEMPORARILY_SUSPENDED"], [/[×✕]/, "SUSPENDED"]];
  return {
    updatedAt: moment(/更新日時：\s*(\d{1,2})\/(\d{1,2})\s+(\d{1,2}:\d{2})/.exec(html)?.slice(1), null, now),
    lifts: [...html.matchAll(/<td class="font-en num">\d+<\/td>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<td class="lift_\d+">([\s\S]*?)<\/td>/g)].map(([, name, time, sign]) => ({ name: plain(name), status: SIGN.find(([like]) => like.test(sign))?.[1] ?? "UNKNOWN", ...hours(plain(time)), remark: "" })),
  };
}
/** Sapporo Teine: the English page, a list with the hours and the status in words. */
export function teine(page) {
  const html = current(page), WORDS = [[/slow/i, "OPERATION_SLOWED"], [/investigat|weather|inspect/i, "OPERATION_TEMPORARILY_SUSPENDED"], [/stand|prepar/i, "STANDBY"], [/suspend/i, "SUSPENDED"], [/clos|finish|end/i, "TODAY_CLOSED"], [/^operating$/i, "OPERATING"]];
  const [, year, month, day, time] = /UPDATED\s*<br>\s*(\d{4})\.(\d{1,2})\.(\d{1,2})\s+(\d{1,2}:\d{2})/.exec(html) ?? [];
  return {
    updatedAt: moment([month, day, time], year),
    lifts: [...html.matchAll(/icon-\w*">([^<]*)<\/p>\s*<p class="list-label__text">([^<]*)<\/p>\s*<p class="list-label__status[^"]*">([^<]*)</g)].map(([, name, text, status]) => ({ name: plain(name), status: WORDS.find(([like]) => like.test(plain(status)))?.[1] ?? "UNKNOWN", ...hours(text), remark: "" })),
  };
}

const say = (body, status = 200) => Response.json(body, { status, headers: { "access-control-allow-origin": "*", "cache-control": status === 200 ? `public, max-age=${KEEP}` : "no-store" } });

export default {
  async fetch(request) {
    const [from, read] = PAGES[new URL(request.url).pathname] ?? [];
    if (!from || !["GET", "HEAD"].includes(request.method)) return say({ error: "Not here" }, 404);
    try {
      const res = await fetch(from, { cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": KEEP, "300-599": 0 } }, signal: AbortSignal.timeout(15e3) });
      if (!res.ok) return say({ error: `The resort's page answered ${res.status}` }, 502);
      const found = read(await res.text());
      return found.lifts.length ? say({ source: from, ...found }) : say({ error: "The resort's page has no lift status" }, 502);
    } catch (error) { return say({ error: String(error.message ?? error) }, 502); }
  },
};
