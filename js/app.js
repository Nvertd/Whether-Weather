import { RESORTS } from "./resorts.js";
import { loadForecast, loadSeason, loadMeasured, localTime, addDays } from "./api.js";
import { build } from "./model.js";
import { icon, sky } from "./icons.js";

const resort = RESORTS[0];
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(`weather:${key}`); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(`weather:${key}`, value); } catch { /* private window */ } };

const state = {
  band: Math.max(0, resort.bands.findIndex((b) => b.m === +read("band"))),
  open: null, // the days that are unfolded; today at first
  view: null, measured: null, at: 0, stale: false,
};

/* ---- Words and numbers ---- */
const dash = "–";
const minus = (n) => String(n).replace("-", "−");
const deg = (v) => (v == null ? dash : `${minus(Math.round(v) || 0)}°`);
const metres = (v) => `${Math.round(v).toLocaleString("en-US")} m`;
const near50 = (v) => metres(Math.round(v / 50) * 50);
const amount = (v, unit) => (v >= 9.95 ? `${Math.round(v)} ${unit}` : v >= 0.95 ? `${+v.toFixed(1)} ${unit}` : `under 1 ${unit}`);
const snowCm = (v) => (v < 0.05 ? "0 cm" : amount(v, "cm"));
const deep = (v) => (v == null ? dash : v < 1 ? "0" : v < 20 ? String(Math.round(v)) : String(Math.round(v / 5) * 5));
const DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const from = (d) => (d == null ? "" : DIRS[Math.round(d / 45) % 8]);
const uvWord = (v) => (v < 3 ? "low" : v < 6 ? "moderate" : v < 8 ? "high" : v < 11 ? "very high" : "extreme");
const dateOf = (day) => new Date(`${day}T00:00Z`);
const fmt = (day, options) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(dateOf(day));
const dayName = (day) => (day === state.view.today ? "Today" : day === addDays(state.view.today, 1) ? "Tomorrow" : fmt(day, { weekday: "short", day: "numeric" }));
const lineText = (h) => {
  if (h.line == null) return dash;
  const base = resort.bands[0].m, top = resort.bands.at(-1).m;
  return h.line < base ? "Below base" : h.line > top ? "Above top" : near50(h.line);
};

/* ---- Parts ---- */
function nowPart(band) {
  const h = band.now, today = band.days[0], sun = state.view.sun[state.view.today];
  const [art, words] = sky(h.phase, h.code, h.day);
  const uv = Math.max(0, ...(today?.hours ?? []).map((x) => x.uv ?? 0));
  const falls = today && today.kind
    ? `Today’s total: ${[today.snowCm >= 0.05 && `${snowCm(today.snowCm)} of snow`, today.rainMm >= 0.1 && `${amount(today.rainMm, "mm")} of rain`].filter(Boolean).join(" and ")}.`
    : "No rain or snow today.";
  const stat = (name, value, more = "") => `<div><dt>${name}</dt><dd>${value} ${more && `<small>${more}</small>`}</dd></div>`;
  const has = (v, f) => (v == null ? dash : f(v));
  return `<section aria-label="Now">
    <p class="muted">Now at ${metres(band.m)}, ${band.name}</p>
    <div class="now"><b>${deg(h.temp)}</b>${icon(art, "big")}</div>
    <p class="lead">${words}, feels like ${deg(h.feels)}. High ${deg(today?.high)}, low ${deg(today?.low)}. ${falls}</p>
    <dl class="stats">
      ${stat("Wind", has(h.wind, (v) => `${Math.round(v)} km/h`), `from ${from(h.dir)}`)}
      ${stat("Gusts", has(h.gust, (v) => `${Math.round(v)} km/h`))}
      ${stat("Chance of rain or snow", has(h.chance, (v) => `${v}%`))}
      ${stat("Humidity", has(h.rh, (v) => `${Math.round(v)}%`), h.dew == null ? "" : `dew point ${deg(h.dew)}`)}
      ${stat("Snow line", lineText(h))}
      ${stat("Freezing level", has(h.freezing, near50))}
      ${stat("Visibility", has(h.visibility, (v) => (v >= 10000 ? `${Math.round(v / 1000)} km` : v >= 1000 ? `${(v / 1000).toFixed(1)} km` : `${Math.round(v / 50) * 50} m`)))}
      ${stat("Cloud cover", has(h.cloud, (v) => `${Math.round(v)}%`))}
      ${stat("Pressure", has(h.pressure, (v) => `${Math.round(v)} hPa`))}
      ${stat("UV, highest today", Math.round(uv), uvWord(uv))}
      ${stat("Sunrise", sun ? sun.rise.slice(11) : dash)}
      ${stat("Sunset", sun ? sun.set.slice(11) : dash)}
    </dl>
  </section>`;
}

function mountainPart() {
  const { bands } = state.view;
  const line = bands[0].now.line;
  const marker = line == null ? "" : `<div class="lineat">Snow line ${line < bands[0].m ? "below the base" : near50(line)}</div>`;
  let placed = false;
  const rows = [];
  for (let n = bands.length - 1; n >= 0; n--) {
    const b = bands[n], h = b.now;
    if (!placed && line >= b.m) { rows.push(marker); placed = true; }
    const [art, words] = sky(h.phase, h.code, h.day);
    const s = b.snow;
    const ground = s.surface == null ? `<small>${snowCm(s.new24)} new in 24 h</small>`
      : `<b>${s.depth < 1 ? "No snow" : `~${deep(s.depth)} cm`}</b><small>${s.depth < 1 ? "on the ground" : s.surface.label}</small>`;
    rows.push(`<button class="band" data-band="${n}" aria-pressed="${n === state.band}">
      <span><b>${metres(b.m)}</b><small>${b.name}</small></span>
      <span class="t">${deg(h.temp)}</span>
      <span class="sky">${icon(art)}<span>${words}</span></span>
      <span>${ground}</span></button>`);
  }
  if (!placed) rows.push(marker);
  const m = state.measured;
  return `<section class="mountain" aria-label="The mountain now">
    <h2>The mountain now</h2>
    <div class="bands">${rows.join("")}</div>
    <p>Depths by altitude are estimates for natural snow, so groomed runs with snowmaking can have more.${m ? ` Measured in ${resort.station.name} (${metres(resort.station.m)}) at ${m.time}: <b>${m.depth} cm</b>.` : ""} See also the <a href="${resort.report}">resort’s own report</a>.</p>
  </section>`;
}

function groundPart(band) {
  const s = band.snow;
  const fell = `<dl>
      <div><dt>New in 24 h</dt><dd>${snowCm(s.new24)}</dd></div>
      <div><dt>In 3 days</dt><dd>${snowCm(s.new72)}</dd></div>
      <div><dt>In 7 days</dt><dd>${snowCm(s.new7d)}</dd></div>
    </dl>`;
  return `<section aria-label="Snow on the ground">
    <h2>Snow on the ground at ${metres(band.m)}</h2>
    <div class="ground">
      <p class="deep">${s.surface ? `${deep(s.depth)} <small>cm, estimated</small>` : `${dash} <small>cm</small>`}</p>
      ${s.surface ? `<div><h3>${s.surface.label}</h3><p class="muted">${s.surface.why}</p></div>`
        : `<p class="muted">The season’s past weather didn’t load, so there is no depth estimate. Refresh to try again.</p>`}
      ${fell}
    </div>
  </section>`;
}

function hoursTable(day) {
  const { bands, now } = state.view;
  const hours = day.hours;
  const nowTime = bands[0].now.time;
  const cls = (h) => (h.time === nowTime ? "is-now" : h.time < now && h.time < nowTime ? "past" : "");
  const row = (name, cell, rowCls = "") => `<tr class="${rowCls}"><th scope="row">${name}</th>${hours.map((h, i) => `<td class="${cls(h)}">${cell(h, i)}</td>`).join("")}</tr>`;
  const none = `<span class="none">${dash}</span>`;
  const small = (v) => (v < 0.05 ? none : v < 9.95 ? v.toFixed(1) : Math.round(v));
  const top = Math.max(4, ...hours.map((h) => h.mm ?? 0)); // mm that fill the column
  const px = (v) => Math.max(2, (v / top) * 60).toFixed(1);
  const bar = (h) => {
    if (!h.phase) return "";
    const part = (mm, color) => (mm >= 0.05 ? `<i style="height:${px(mm)}px;--c:var(--${color})"></i>` : "");
    return `<span class="col" title="${h.time.slice(11)}: ${h.snowMm.toFixed(1)} mm of water as snow, ${h.rainMm.toFixed(1)} mm as rain">${part(h.snowMm, "snow")}${part(h.rainMm, "rain")}</span>`;
  };
  const word = { snow: "snow", rain: "rain", mix: "rain and snow" };
  const strips = [...bands].reverse().map((b) => {
    const list = b.days.find((d) => d.day === day.day)?.hours ?? [];
    return row(metres(b.m), (_, i) => {
      const h = list[i];
      if (!h?.phase) return `<span class="cell" title="${metres(b.m)}: dry"><span class="sr">dry</span></span>`;
      const text = `${h.time.slice(11)} at ${metres(b.m)}: ${word[h.phase]}, ${deg(h.temp)}, ${h.snowCm.toFixed(1)} cm of snow, ${h.rainMm.toFixed(1)} mm of rain`;
      return `<span class="cell" style="--c:var(--${h.phase})" title="${text}"><span class="sr">${word[h.phase]}</span></span>`;
    }, `strip${b.m === bands[state.band].m ? " on" : ""}`);
  }).join("");
  return `<table>
    <caption class="sr">Hours of ${fmt(day.day, { weekday: "long", day: "numeric", month: "long" })}</caption>
    <thead><tr><th scope="row">Hour</th>${hours.map((h) => `<th scope="col" class="${cls(h)}">${h.time === nowTime ? "Now" : h.time.slice(11, 13)}</th>`).join("")}</tr></thead>
    <tbody>
      ${row("Weather", (h) => { const [a, w] = sky(h.phase, h.code, h.day); return `<span title="${w}">${icon(a)}<span class="sr">${w}</span></span>`; })}
      ${row("Temperature", (h) => deg(h.temp), "temp")}
      ${row("Feels like", (h) => deg(h.feels))}
      ${hours.some((h) => h.phase) ? row("Rain and snow", bar, "falls") : ""}
      ${row("Snow, cm", (h) => small(h.snowCm ?? 0))}
      ${row("Rain, mm", (h) => small(h.rainMm ?? 0))}
      ${row("Chance, %", (h) => h.chance ?? dash)}
      ${row("Wind, km/h", (h) => (h.wind == null ? dash : `${h.dir == null ? "" : icon("arrow", "arrow", `rotate:${Math.round(h.dir + 180) % 360}deg`)}<span class="sr">from ${from(h.dir)}</span> ${Math.round(h.wind)}`))}
      ${row("Gusts, km/h", (h) => (h.gust == null ? dash : Math.round(h.gust)))}
      ${row("Snow line, m", (h) => (h.line == null ? dash : h.line < bands[0].m ? "base" : h.line > bands.at(-1).m ? "top+" : Math.round(h.line / 50) * 50))}
    </tbody>
    <tbody><tr class="group"><th scope="row">By altitude</th><td colspan="${hours.length}"></td></tr>${strips}</tbody>
  </table>`;
}

function daysPart(band) {
  const days = band.days;
  const low = Math.min(...days.map((d) => d.low)), high = Math.max(...days.map((d) => d.high));
  const pct = (v) => `${(((v - low) / Math.max(1, high - low)) * 100).toFixed(1)}%`;
  const rows = days.map((d, i) => {
    const open = state.open.has(d.day);
    const [art, words] = sky(d.kind, d.sky);
    const much = d.kind ? [
      d.snowCm >= 0.05 && d.kind !== "rain" && `<span style="--c:var(--snow)">${snowCm(d.snowCm)}</span>`,
      d.rainMm >= 0.1 && d.kind !== "snow" && `<span style="--c:var(--rain)">${amount(d.rainMm, "mm")}</span>`,
    ].filter(Boolean).join("") : "";
    return `${i === 7 ? '<p class="later"><b>Second week.</b> Treat these days as a trend. Amounts and timing will change.</p>' : ""}
      <div class="dayrow">
      <button class="day" data-day="${d.day}" aria-expanded="${open}" aria-controls="h-${d.day}">
        <b>${dayName(d.day)}</b>
        <span class="what">${icon(art)}<span>${words}</span></span>
        <span class="much">${much}</span>
        <span class="side chance">${d.chance == null ? "" : `<span class="sr">chance of rain or snow </span>${d.chance}%`}</span>
        <span class="range"><span>${deg(d.low)}</span><i style="--l:${pct(d.low)};--r:calc(100% - ${pct(d.high)})"></i><span>${deg(d.high)}</span></span>
        <span class="side gust">${d.gust == null ? "" : `<span class="sr">gusts to </span>${Math.round(d.gust)} km/h`}</span>
        ${icon("chevron", "chev")}
      </button>
      <div class="hours" id="h-${d.day}" tabindex="0" role="region" aria-label="Hours of ${dayName(d.day)}" ${open ? "" : "hidden"}>${open ? hoursTable(d) : ""}</div>
      </div>`;
  }).join("");
  return `<section aria-label="Forecast">
    <div class="bar"><h2>${days.length}-day forecast</h2>
      <div class="segment" role="group" aria-label="Altitude">${resort.bands.map((b, n) => `<button data-band="${n}" aria-pressed="${n === state.band}" title="${b.name}">${metres(b.m)}</button>`).join("")}</div>
    </div>
    <div class="legend"><span style="--c:var(--snow)">Snow</span><span style="--c:var(--mix)">Rain and snow</span><span style="--c:var(--rain)">Rain</span></div>
    <div class="days">${rows}</div>
  </section>`;
}

/* ---- Drawing ---- */
function draw() {
  if (!state.view) return;
  const band = state.view.bands[state.band];
  state.open ??= new Set([state.view.today]);
  const scrolls = new Map([...document.querySelectorAll(".hours:not([hidden])")].map((el) => [el.id, el.scrollLeft]));
  const focus = document.activeElement?.closest?.("[data-band], [data-day]");
  const inBar = focus?.closest(".segment") ? ".segment " : focus?.dataset.band ? ".bands " : "";
  const find = focus && (focus.dataset.day ? `[data-day="${focus.dataset.day}"]` : `${inBar}[data-band="${focus.dataset.band}"]`);
  $("app").innerHTML = `${state.stale ? '<p class="notice bad">Couldn’t reach the weather service. This is the last saved forecast.</p>' : ""}
    <div class="first">${nowPart(band)}${mountainPart()}</div>${groundPart(band)}${daysPart(band)}`;
  for (const el of document.querySelectorAll(".hours:not([hidden])")) {
    if (scrolls.has(el.id)) el.scrollLeft = scrolls.get(el.id); else toNow(el);
  }
  if (find) document.querySelector(find)?.focus({ preventScroll: true });
  $("updated").textContent = `Updated ${localTime(resort.timezone, new Date(state.at)).slice(11)} ${resort.clock}`;
}
/** Scrolls a day's hours so that the current one comes first. */
function toNow(el) {
  const cell = el.querySelector("thead .is-now");
  if (cell) el.scrollLeft = cell.offsetLeft - el.querySelector("thead th").offsetWidth - 8;
}
function drawTheme() {
  const light = document.documentElement.dataset.theme === "light";
  $("theme").innerHTML = icon(light ? "moon" : "sun");
  $("theme").setAttribute("aria-label", light ? "Use the dark theme" : "Use the light theme");
  document.querySelector('meta[name="theme-color"]').content = light ? "#e9edf3" : "#36393f";
}

/* ---- Loading ---- */
let loading = false;
async function load(force = false) {
  if (loading) return;
  loading = true;
  $("refresh").classList.add("busy");
  // The season and the station may fail on their own; the forecast still shows.
  const quiet = (promise) => promise.catch((error) => { console.warn(error); return null; });
  const season = quiet(loadSeason(resort)), measured = quiet(loadMeasured(resort));
  try {
    const forecast = await loadForecast(resort, { force });
    const show = (past) => {
      state.at = forecast.at;
      state.stale = forecast.stale;
      state.view = build(resort, forecast.bands, past, localTime(resort.timezone));
      draw();
    };
    if (!state.view) show(null);
    const [past, m] = await Promise.all([season, measured]);
    state.measured = m;
    show(past);
  } catch (error) {
    console.error(error);
    if (!state.view) $("app").innerHTML = `<p class="notice bad">${error.status === 429 ? "The free weather service has had too many requests from your network. Try again later." : "The forecast didn’t load. Check your connection."} <button id="again">Try again</button></p>`;
  } finally {
    loading = false;
    $("refresh").classList.remove("busy");
  }
}

$("resort").textContent = resort.name;
$("place").textContent = `${resort.place}, ${resort.bands[0].m} to ${metres(resort.bands.at(-1).m)}`;
$("refresh").innerHTML = icon("refresh");
drawTheme();

$("refresh").addEventListener("click", () => load(true));
$("theme").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  save("theme", theme);
  drawTheme();
});
$("app").addEventListener("click", (event) => {
  if (event.target.closest("#again")) return load(true);
  const band = event.target.closest("[data-band]"), day = event.target.closest("[data-day]");
  if (band) {
    state.band = +band.dataset.band;
    save("band", resort.bands[state.band].m);
    draw();
  } else if (day) {
    const key = day.dataset.day;
    if (!state.open.delete(key)) state.open.add(key);
    draw();
  }
});
const wake = () => { if (document.visibilityState === "visible") load(); };
document.addEventListener("visibilitychange", wake);
setInterval(wake, 10 * 60e3);
load();
