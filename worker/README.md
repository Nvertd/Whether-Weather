# The helper

A Cloudflare Worker named `whether-weather`, at https://whether-weather.nvertd.workers.dev, on the free plan. It reads sources that a page may not read itself.

- `/lifts/goryu`: the lift table of [Hakuba Goryu's page on hakubavalley.com](https://www.hakubavalley.com/weather/detail_goryu/), for the four lifts of Iimori. Its robots.txt allows reading it, and no terms for reuse were found.
- `/lifts/madarao-kogen`, `/lifts/tangram`, `/lifts/nozawa-onsen`, `/lifts/sapporo-teine`: the lift tables of the resorts' own pages: [Madarao](https://www.madarao.jp/ski/conditions), [Tangram](https://www.tangram.jp/ski/ski/lift.php), [Nozawa Onsen](https://nozawaski.com/winter/lift_price/lift_time/), [Sapporo Teine](https://sapporo-teine.com/snow/lang/en/trailstatus/). Each has its own reader in `helper.js`, and all four give the same shape: name, status, hours, remark. Their robots.txt allow it (Tangram has none). Whether their terms say something about reuse is not checked.

One answer is shared for a minute, so the resort's site gets about one request a minute from each region however many people look. The free plan's 100,000 requests a day are shared with the other Workers of the account. The page asks at most once a minute, only while the lifts of such a resort are in sight. When the helper is down, those lifts show as unknown and everything else goes on.

**To change it:** edit `helper.js`, run `node --test`, then upload the file as the module `helper.js` of that Worker, with `npx wrangler deploy worker/helper.js --name whether-weather --compatibility-date 2026-12-01` or through the Cloudflare API. A new source is one more line in `PAGES` and a function that reads its page. When a resort rebuilds its page, that function finds no lifts, the helper answers with an error, and the lifts show as unknown.

**Why it doesn't share weather answers:** [Open-Meteo](https://open-meteo.com/en/terms) allows 10,000 calls a day and counts them per Cloudflare account, so all visitors together would have what each one has now. Keeping one resort fresh all day (every 15 minutes) takes roughly 2,000 calls, as large requests count several times, so about five busy resorts would use it up. The lift feeds need no helper either, because any page may read them.
