import { RESORTS } from "./resorts.js";
import { loadForecast, loadSeason, loadRecorded, localTime, addDays } from "./api.js";
import { build, recordedHour } from "./model.js";
import { icon, sky } from "./icons.js";
import { tempColor, windColor, gradient, UV } from "./scales.js";
import { ring, sunArc, chanceBars, trend, depthChart } from "./gfx.js";

const resort = RESORTS[0];
const LOOK_BACK = 4; // hours before now that the hourly view opens on
const STRIP_DAYS = 3; // days in the hourly view, from today
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(`weather:${key}`); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(`weather:${key}`, value); } catch { /* private window */ } };

const bandAt = (m) => resort.bands.findIndex((b) => b.m === m);
const savedBand = bandAt(+read(`${resort.id}:band`));
const state = {
  band: savedBand < 0 ? bandAt(resort.main) : savedBand,
  open: new Set(), // the days that are unfolded
  tab: location.hash === "#forecast" ? "forecast" : "now",
  scrolls: new Map(), // how far each table of hours is scrolled
  view: null, station: null, // the recorded hours, once they are in
  at: 0, stale: false,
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
const fmt = (day, options) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(`${day}T00:00Z`));
const dayName = (day) => (day === state.view.today ? "Today" : day === addDays(state.view.today, 1) ? "Tomorrow" : fmt(day, { weekday: "short", day: "numeric" }));
const minutes = (time) => +time.slice(11, 13) * 60 + +time.slice(14, 16);
const seen = (v) => (v >= 10000 ? `${Math.round(v / 1000)} km` : v >= 1000 ? `${(v / 1000).toFixed(1)} km` : `${Math.round(v / 50) * 50} m`);
const KIND = { snow: "snow", rain: "rain", mix: "slush" };

/* ---- Notes that show on hover, focus or tap ---- */
const NOTES = {
  "Feels like": "The temperature adjusted for wind and damp: what bare skin would notice.",
  "Gusts": "The strongest short burst of wind in the hour. The forecast has one gust value for the whole resort area, not for each lift.",
  "Upper lifts": `Forecast wind in the open air at ${metres(resort.windy.m)}, the height of the ${resort.windy.lifts}. Strong wind stops these lifts first.`,
  "Chance": "How likely it is that any rain or snow falls in the hour. It says nothing about how much.",
  "Dew point": "The temperature where this air turns damp. When it is close to the air temperature, expect fog, frost or cloud.",
  "Snow line": "The altitude where falling rain turns to snow. Expect snow above it and rain below it.",
  "Freezing level": "The altitude where the air is 0 °C. Snow on the ground can melt below it.",
  "Slush": "Rain and snow falling together. It lands wet and heavy.",
  "Visibility": "How far you can see. Under 200 m you can’t make out the next marker pole.",
  "UV index": "How fast the sun burns skin. Snow reflects much of it, so slopes get more than this number.",
  "Pressure": "Air pressure at sea level. Falling often means bad weather is coming, rising that it clears.",
  "Estimated": "Worked out from this season’s snowfall, warmth and rain at this altitude. Natural snow only.",
};
const SURFACES = {
  bare: "Not enough natural snow to stay on the ground.",
  wet: "Warm or rained-on snow. It is heavy, slow and grabs at skis.",
  icy: "Thawed snow that froze again. It is hard and fast, with little grip.",
  crust: "Fresh snow over a frozen layer. Edges can break through to the hard layer.",
  wind: "New snow that the wind has packed or moved. Depth varies a lot over short distances.",
  powder: "Deep, cold, light snow that has not thawed.",
  soft: "A few centimetres of cold new snow over a firm base.",
  packed: "Older cold snow that has settled and firmed up.",
};
const hint = (label, note = NOTES[label]) => `<button type="button" class="hint" data-tip="${note}">${label}</button>`;
const surfaceName = (s) => hint(s.label, SURFACES[s.key]);
const chip = (v, color, text) => `<span class="chip" style="--v:${color(v)}">${text}</span>`;
const tempChip = (v) => (v == null ? dash : chip(v, tempColor, deg(v)));
const windChip = (v) => (v == null ? dash : chip(v, windColor, Math.round(v)));

/* ---- Now ---- */
function nowPart(n) {
  const { bands, nowIndex, now, sun } = state.view;
  const band = bands[n], h = band.now, today = band.days[0], sunny = sun[state.view.today];

  const uv = Math.round(Math.max(0, ...(today?.hours ?? []).map((x) => x.uv ?? 0)));
  const uvAt = UV.findIndex(([limit]) => uv < limit);
  const views = [[200, "Fog"], [1000, "Poor"], [10000, "Fair"], [Infinity, "Clear"]];
  const viewAt = h.visibility == null ? -1 : views.findIndex(([limit]) => h.visibility < limit);
  const steps = (list, at, color) => `<div class="steps">${list.map((_, i) => `<i class="${i === at ? "at" : ""}"${color ? ` style="--v:${color(i)}"` : ""}></i>`).join("")}</div>`;

  const next = band.hours.slice(nowIndex, nowIndex + 12);
  const air = band.hours.slice(nowIndex, nowIndex + 37).map((x) => ({ v: x.pressure, tip: `${x.time.slice(11)}: ${x.pressure == null ? dash : Math.round(x.pressure)} hPa` }));
  const change = (band.hours[nowIndex + 6]?.pressure ?? h.pressure) - h.pressure;
  const tile = (cls, name, picture, text) => `<div class="tile ${cls}"><h3>${name}</h3>${picture}<p>${text}</p></div>`;

  return `<section class="tilesec" aria-label="More for now">
    <p class="muted">Now at ${metres(band.m)}, ${band.name} (${band.lift})</p>
    <div class="tiles">
      ${tile("wide", `${hint("Chance", NOTES.Chance)} of rain or snow, next 12 hours`, chanceBars(next), `${h.chance ?? dash}% now, up to ${Math.max(0, ...next.map((x) => x.chance ?? 0))}%`)}
      ${tile("wide", `${hint("Pressure")}, next 36 hours`, h.pressure == null ? "" : trend(air, 0), h.pressure == null ? dash : `${Math.round(h.pressure)} hPa, ${change > 1 ? "rising" : change < -1 ? "falling" : "steady"}`)}
      ${tile("", "Sun", sunny ? sunArc(minutes(now), minutes(sunny.rise), minutes(sunny.set)) : "", sunny ? `<span class="ends"><span><span class="sr">Sunrise </span>${sunny.rise.slice(11)}</span><span><span class="sr">Sunset </span>${sunny.set.slice(11)}</span></span>` : dash)}
      ${tile("", "Humidity", ring(h.rh), `${hint("Dew point")} ${deg(h.dew)}`)}
      ${tile("", "Cloud cover", ring(h.cloud), h.cloud == null ? dash : h.cloud < 20 ? "Clear" : h.cloud < 60 ? "Some cloud" : h.cloud < 90 ? "Mostly cloudy" : "Overcast")}
      <div class="tile pair">
        <div><h3>${hint("Visibility")}</h3>${steps(views, viewAt)}<p>${h.visibility == null ? dash : `${seen(h.visibility)}, ${views[viewAt][1].toLowerCase()}`}</p></div>
        <div><h3>${hint("UV index")} today</h3>${steps(UV, uvAt, (i) => UV[i][2])}<p>${uv}, ${UV[uvAt][1].toLowerCase()}</p></div>
      </div>
    </div>
  </section>`;
}

/* ---- The mountain and its snow ---- */
// This part is made once and then only filled again, because the 3D view lives in it.
const mountain = document.createElement("section");
mountain.className = "mountain";
mountain.setAttribute("aria-label", "The mountain now");
const info = (label, inside, cls = "") => `<details class="info ${cls}"><summary class="iconbtn" aria-label="${label}">${icon("info")}</summary><div class="note">${inside}</div></details>`;
const bandButton = (n) => `<button class="band${resort.bands[n].m === resort.main ? " main" : ""}" data-band="${n}"></button>`;
/** The labels from the top down. A folded altitude sits closed on top of the one below it. */
const bandList = () => resort.bands.map((b, n) => {
  if (b.folded) return "";
  const up = resort.bands[n + 1];
  return up?.folded ? `<div class="stack"><button class="unfold" id="unfold" aria-expanded="false" aria-controls="fold"><span>${metres(up.m)}<span class="name">, ${up.name}</span></span>${icon("chevron", "chev")}</button>
    <div class="fold" id="fold" hidden>${bandButton(n + 1)}</div>${bandButton(n)}</div>` : bandButton(n);
}).reverse().join("");
mountain.innerHTML = `<div class="title"><h2>The mountain now</h2>${info("About the snow depths", '<p class="about"></p>')}</div>
  <div class="scene">
    <svg class="leaders" aria-hidden="true"></svg>
    <div class="tag tag-zero"></div><div class="tag tag-snow"></div><div class="tag tag-wind" data-wind="high"></div><div class="tag tag-wind" data-wind="low"></div>
    <div class="bands">${bandList()}</div>
    <div class="views" hidden>
      <button class="iconbtn" data-look="1.25" aria-label="Closer">${icon("plus")}</button>
      <button class="iconbtn" data-look="0.8" aria-label="Farther">${icon("minus")}</button>
      <button class="iconbtn" data-look="home" aria-label="First view">${icon("home")}</button>
      <svg class="compass" viewBox="0 0 44 44" role="img" aria-label="North"><g class="rose"><path d="M22 14l6 17-6-4-6 4z"/><text x="22" y="11">N</text></g></svg>
    </div>
    <div class="credits" hidden><span>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, Copernicus, ESA</span>${info("About the 3D model", '<p class="credit"></p>', "up")}</div>
  </div>`;
/** Opens or closes the altitude that is rarely open. */
function unfold(open) {
  const button = mountain.querySelector("#unfold");
  if (!button) return;
  button.setAttribute("aria-expanded", open);
  mountain.querySelector("#fold").hidden = !open;
  model?.draw();
}
let model = null; // the running 3D view

function fillMountain() {
  const { bands } = state.view, h = bands[state.band].now;
  const deepest = Math.max(20, ...bands.map((b) => b.snow.depth ?? 0));
  bands.forEach((b, n) => {
    const [art, words] = sky(b.now.phase, b.now.code, b.now.day), s = b.snow;
    const ground = s.surface == null ? `<small>${snowCm(s.new24)} new in 24 h</small>`
      : `<b>${s.depth < 1 ? "No snow" : `~${deep(s.depth)} cm`}</b><i class="depth" style="--w:${((s.depth / deepest) * 100).toFixed(0)}%"></i><small>${s.depth < 1 ? "on the ground" : s.surface.label}</small>`;
    const el = mountain.querySelector(`[data-band="${n}"]`);
    el.setAttribute("aria-pressed", n === state.band);
    el.innerHTML = `<span class="who"><b>${metres(b.m)}</b><small>${b.m === resort.main ? b.known ?? b.name : b.name}</small></span>
      <span class="t">${tempChip(b.now.temp)}</span>
      <span class="sky">${icon(art)}<span>${words}</span></span>
      <span class="snowy">${ground}</span>`;
  });
  if (resort.bands[state.band].folded) unfold(true); // the chosen altitude always shows
  const level = (cls, name, m, low) => {
    const el = mountain.querySelector(cls);
    el.hidden = m == null;
    if (m != null) el.innerHTML = `${name} <b>${low ? "below the base" : near50(m)}</b>`;
  };
  level(".tag-snow", "Snow line", h.line, h.line < bands[0].m);
  level(".tag-zero", "0 °C", h.freezing, h.freezing < bands[0].m);
  // Two winds: the open air at the top, and the ground of the resort area. Without the first there is one.
  const winds = { high: h.top && { ...h.top, name: `Wind at ${metres((resort.nowWind ?? resort.windy).m)}` }, low: h.wind == null ? null : { wind: h.wind, dir: h.dir, name: h.top ? "Lower slopes" : "Wind" } };
  for (const [key, w] of Object.entries(winds)) {
    const el = mountain.querySelector(`[data-wind="${key}"]`);
    el.hidden = !w;
    if (w) el.innerHTML = `<span class="name">${w.name} </span>${windChip(w.wind)} km/h ${from(w.dir)}`;
  }
  const m = state.station?.latest;
  mountain.querySelector(".about").innerHTML = `Depths by altitude are estimates for natural snow, so groomed runs with snowmaking can have more.${m ? ` Recorded in ${resort.station.name} (${metres(resort.station.m)}) at ${m.time}: <b>${m.depth} cm</b>.` : ""} See also the <a href="${resort.report}">resort’s own report</a>.`;
  model?.update({ line: h.line, freezing: h.freezing, winds });
}
async function startModel() {
  try {
    const { startMountain } = await import("./mountain.js");
    model = await startMountain(mountain.querySelector(".scene"), resort, resort.model);
    mountain.querySelector(".views").hidden = mountain.querySelector(".credits").hidden = false;
    mountain.querySelector(".credit").textContent = `${model.copyright} Heights are exaggerated.`;
    model.theme(document.documentElement.dataset.theme);
    fillMountain();
  } catch (error) { console.warn(error); } // no WebGL or no model: the labels stay a list
}

function groundPart(band) {
  const s = band.snow, { hours } = band, { nowIndex, now, today } = state.view;
  const most = Math.max(10, s.new7d);
  const fell = [["24 h", s.new24], ["3 days", s.new72], ["7 days", s.new7d]].map(([name, v]) =>
    `<div><dt>${name}</dt><dd><i class="depth" style="--w:${((v / most) * 100).toFixed(0)}%"></i><span>${snowCm(v)}</span></dd></div>`).join("");
  let chart = "";
  if (s.surface) {
    // One point a day, at the present hour of the day.
    const points = hours.filter((h) => h.time.slice(11, 13) === hours[nowIndex].time.slice(11, 13) && h.depth != null)
      .map((h) => {
        const day = h.time.slice(0, 10), here = h === hours[nowIndex];
        return { v: h.depth, here, label: here ? "Now" : fmt(day, { weekday: "short" }) === "Mon" && Math.abs(Date.parse(day) - Date.parse(today)) > 1.5 * 864e5 ? fmt(day, { day: "numeric", month: "short" }) : "",
          tip: `${fmt(day, { weekday: "short", day: "numeric", month: "short" })}: about ${deep(h.depth)} cm${h.time > now && !here ? " expected" : ""}` };
      });
    chart = `<figure><figcaption>Estimated depth, past week and next two</figcaption>${depthChart(points, points.findIndex((p) => p.here))}</figure>`;
  }
  return `<section class="ground" aria-label="Snow on the ground">
    <h2>Snow on the ground at ${metres(band.m)}</h2>
    <div class="deeprow">
      <p class="deep">${s.surface ? `${deep(s.depth)} <small>cm, ${hint("estimated", NOTES.Estimated)}</small>` : `${dash} <small>cm</small>`}</p>
      ${s.surface ? `<div><h3>${surfaceName(s.surface)}</h3><p class="muted">${s.surface.why}</p></div>`
        : "<p class=\"muted\">The season’s past weather didn’t load, so there is no depth estimate. Refresh to try again.</p>"}
    </div>
    <h3>New snow in the last, ${hint("estimated", NOTES.Estimated)}</h3>
    <dl class="fell">${fell}</dl>
    ${chart}
  </section>`;
}

/* ---- Hours ---- */
/**
 * Hours `first` to `last` as a table. Before now it shows only what the station recorded, and a
 * dash where it has nothing. From now on it shows the forecast for the chosen altitude.
 */
function hoursTable(first, last, caption) {
  const { bands, nowIndex } = state.view, { station } = resort, band = bands[state.band];
  const hours = band.hours.slice(first, last).map((h, i) => {
    const past = first + i < nowIndex;
    return { h, past, now: first + i === nowIndex, got: past && station ? recordedHour(state.station?.hours[h.time], station.m) : null };
  });
  const classes = hours.map(({ h, past, now }, i) => [h.day ? "day-h" : "night-h", now ? "is-now" : past ? "past" : "", i && h.time.endsWith("T00:00") ? "newday" : ""].join(" ").trim());
  const none = `<span class="none">${dash}</span>`;
  /** `ahead` draws a forecast hour, `before` a recorded one. */
  const row = (name, ahead, before = () => none, rowCls = "") => `<tr class="${rowCls}"><th scope="row">${name}</th>${hours.map(({ h, past, got }, i) =>
    `<td class="${classes[i]}">${past ? (got ? before(got, h) : none) : h.temp == null ? "" : ahead(h, i)}</td>`).join("")}</tr>`;
  const small = (v) => (v < 0.05 ? none : v < 9.95 ? v.toFixed(1) : Math.round(v));
  const measured = (v) => (v < 0.05 ? "0" : small(v)); // a recorded zero is not a gap
  const recorded = (h) => `${h.time.slice(11)}, recorded in ${station.name}`;

  const top = Math.max(4, ...hours.map(({ h, past, got }) => (past ? got?.mm : h.mm) ?? 0)); // mm that fill the column
  const bar = (x, tip) => {
    const part = (mm, kind) => (mm >= 0.05 ? `<i class="p-${kind}" style="height:${Math.max(3, (mm / top) * 60).toFixed(1)}px"></i>` : "");
    return x.phase ? `<span class="col" data-tip="${tip}">${part(x.snowMm, "snow")}${part(x.rainMm, "rain")}</span>` : "";
  };
  const wind = (x) => (x.wind == null ? none : `${x.dir == null ? "" : icon("arrow", "arrow", `rotate:${Math.round(x.dir + 180) % 360}deg`)}<span class="sr">from ${from(x.dir)}</span>${windChip(x.wind)}`);
  const { windy } = resort;
  const picture = (a, w, time) => `<span data-tip="${time}: ${w}">${icon(a)}<span class="sr">${w}</span></span>`;
  const pastSky = (r, h) => {
    if (r.phase) return picture(sky(r.phase)[0], `${r.mm} mm recorded, probably ${KIND[r.phase]}`, h.time.slice(11));
    if (!h.day || r.sun == null) return none; // the station has no eyes for clouds
    return picture(r.sun >= 0.7 ? "sun" : r.sun >= 0.2 ? "partly" : "cloud", `${Math.round(r.sun * 60)} minutes of sunshine recorded`, h.time.slice(11));
  };

  const split = hours.filter((x) => x.past).length, ahead = hours.length - split;
  const zone = (count, cls, text) => (count ? `<th colspan="${count}" class="${cls}"><span>${text}</span></th>` : "");
  const zones = `<tr class="zones"><td></td>${zone(split, "zone-past", `Recorded${split > 2 || !ahead ? `, ${station ? metres(station.m) : ""}` : ""}`)}${zone(ahead, "zone-next", `Forecast, ${metres(band.m)}`)}</tr>`;
  const days = [...new Set(hours.map(({ h }) => h.time.slice(0, 10)))];
  const heads = days.length < 2 ? "" : `<tr class="dates"><td></td>${days.map((day, i) =>
    `<th colspan="${hours.filter(({ h }) => h.time.startsWith(day)).length}" class="${i ? "newday" : ""}"><span>${dayName(day)}${dayName(day).includes(" ") ? "" : ` <small>${fmt(day, { weekday: "short", day: "numeric" })}</small>`}</span></th>`).join("")}</tr>`;

  const strips = [...bands].reverse().map((b) => `<tr class="strip${b === band ? " on" : ""}"><th scope="row">${metres(b.m)} <small>${b.name}</small></th>${split ? `<td colspan="${split}" class="blank"></td>` : ""}${hours.slice(split).map((_, i) => {
    const h = b.hours[first + split + i], open = `<td class="${classes[split + i]}">`;
    if (h.temp == null) return `${open}</td>`;
    if (!h.phase) return `${open}<span class="sr">dry</span></td>`;
    const text = `${h.time.slice(11)} at ${metres(b.m)}, ${b.name}: ${KIND[h.phase]}, ${deg(h.temp)}, ${h.snowCm.toFixed(1)} cm of snow, ${h.rainMm.toFixed(1)} mm of rain`;
    return `${open}<span class="cell p-${h.phase}" data-tip="${text}"><span class="sr">${KIND[h.phase]}</span></span></td>`;
  }).join("")}</tr>`).join("");

  return `<table>
    <caption class="sr">${caption}</caption>
    <thead>${heads}${zones}<tr><th scope="row">Hour</th>${hours.map(({ h, now }, i) => `<th scope="col" data-hour="${+h.time.slice(11, 13)}" class="${classes[i]}"><span>${now ? "Now" : h.time.slice(11, 13)}</span></th>`).join("")}</tr></thead>
    <tbody>
      ${row("Weather", (h) => picture(...sky(h.phase, h.code, h.day), h.time.slice(11)), pastSky)}
      ${row("Temperature", (h) => tempChip(h.temp), (r, h) => (r.temp == null ? none : `<span data-tip="${recorded(h)}: ${minus(r.temp.toFixed(1))}°. The model’s estimate for ${metres(band.m)} was ${deg(h.temp)}.">${tempChip(r.temp)}</span>`), "temp")}
      ${row(hint("Feels like"), (h) => tempChip(h.feels))}
      ${hours.some(({ h, past, got }) => (past ? got?.phase : h.phase)) ? row("Rain and snow",
        (h) => bar(h, `${h.time.slice(11)}: ${h.snowMm.toFixed(1)} mm of water as snow, ${h.rainMm.toFixed(1)} mm as rain`),
        (r, h) => (r.mm == null ? none : bar(r, `${recorded(h)}: ${r.mm} mm of water, probably ${KIND[r.phase]}`)), "falls") : ""}
      ${row("Snow, cm", (h) => small(h.snowCm ?? 0), (r) => (r.snowCm == null ? none : measured(Math.max(0, r.snowCm))))}
      ${row("Rain, mm", (h) => small(h.rainMm ?? 0), (r) => (r.rainMm == null ? none : measured(r.rainMm)))}
      ${row(`${hint("Chance")}, %`, (h) => h.chance ?? dash)}
      ${windy && hours.some(({ h }) => h.high) ? row(`${hint("Wind", NOTES["Upper lifts"])} at ${windy.name}, km/h`, (h) => (h.high ? wind(h.high) : none)) : row("Wind, km/h", wind, wind)}
      ${row(`${hint("Gusts")}, km/h`, (h) => windChip(h.highGust))}
      ${row(`${hint("Snow line")}, m`, (h) => (h.line == null ? dash : h.line < bands[0].m ? "base" : h.line > bands.at(-1).m ? "top+" : Math.round(h.line / 50) * 50))}
    </tbody>
    <tbody><tr class="group"><th scope="row">By altitude</th>${split ? `<td colspan="${split}" class="blank">Not recorded</td>` : ""}${classes.slice(split).map((c) => `<td class="${c}"></td>`).join("")}</tr>${strips}</tbody>
  </table>`;
}

/** What the hours before now are made of. */
function pastNote() {
  const s = resort.station;
  if (!s) return "";
  if (!state.station) return `The recorded values from ${s.name} haven’t loaded, so hours before now are empty.`;
  return `Hours before now are recorded by the Japan Meteorological Agency in ${s.name} at ${metres(s.m)}, the nearest station. No public station records hour by hour on the mountain. The station measures how much fell, and rain or snow is worked out from its temperature and humidity. No wind is recorded at the ${resort.windy.name}.`;
}

function stripPart() {
  const { bands, nowIndex, today } = state.view, { hours } = bands[state.band];
  const midnight = hours.findIndex((h) => h.time.startsWith(today)), end = hours.findIndex((h) => h.time.startsWith(addDays(today, STRIP_DAYS)));
  const first = Math.max(0, Math.min(midnight, nowIndex - LOOK_BACK));
  return `<h2>Hour by hour</h2>
    <div class="legend">
      <span class="p"><i class="p-snow"></i>Snow</span><span class="p"><i class="p-mix"></i>${hint("Slush")}</span><span class="p"><i class="p-rain"></i>Rain</span>
      <span>−20° <i class="scale" style="background:${gradient(tempColor, -20, 20)}"></i> 20°</span>
      <span>Wind 0 <i class="scale" style="background:${gradient(windColor, 0, 80)}"></i> 80 km/h</span>
    </div>
    <div class="hours card" id="strip" tabindex="0" role="region" aria-label="Hour by hour">${hoursTable(first, end < 0 ? hours.length : end, `Hours from ${hours[first].time.slice(11)} today for ${STRIP_DAYS} days`)}</div>
    <p class="muted under">Scroll left for earlier today. ${pastNote()}</p>
    <p class="muted under">Wind is the forecast for open air at ${metres(resort.windy.m)}, the height of the ${resort.windy.lifts}, which strong wind stops first. Gusts are one value for the whole resort area.</p>`;
}

/* ---- 14 days ---- */
function daysPart(band) {
  const days = band.days;
  const low = Math.min(...days.map((d) => d.low)), high = Math.max(...days.map((d) => d.high));
  const pct = (v) => `${(((v - low) / Math.max(1, high - low)) * 100).toFixed(1)}%`;
  const rows = days.map((d, i) => {
    const open = state.open.has(d.day);
    const [art, words] = sky(d.kind, d.sky, d.light);
    const much = d.kind ? [
      d.snowCm >= 0.05 && d.kind !== "rain" && `<span><i class="p-snow"></i>${snowCm(d.snowCm)}</span>`,
      d.rainMm >= 0.1 && d.kind !== "snow" && `<span><i class="p-rain"></i>${amount(d.rainMm, "mm")}</span>`,
    ].filter(Boolean).join("") : "";
    return `${i === 7 ? '<p class="later"><b>Second week.</b> Treat these days as a trend. Amounts and timing will change.</p>' : ""}
      <div class="dayrow">
      <button class="day" data-day="${d.day}" aria-expanded="${open}" aria-controls="h-${d.day}">
        <b>${i ? dayName(d.day) : "Rest of today"}</b>
        <span class="what">${icon(art)}<span>${words}</span></span>
        <span class="much">${much}</span>
        <span class="side chance">${d.chance == null ? "" : `<span class="sr">chance of rain or snow </span>${d.chance}%`}</span>
        <span class="range"><span>${deg(d.low)}</span><i style="--l:${pct(d.low)};--r:calc(100% - ${pct(d.high)});--g:${gradient(tempColor, d.low, d.high, 4)}"></i><span>${deg(d.high)}</span></span>
        <span class="side gust">${d.gust == null ? "" : `<span class="sr">gusts to </span>${windChip(d.gust)} km/h`}</span>
        ${icon("chevron", "chev")}
      </button>
      <div class="hours" id="h-${d.day}" tabindex="0" role="region" aria-label="Hours of ${dayName(d.day)}" ${open ? "" : "hidden"}>${open ? hoursTable(d.first, d.first + d.hours.length, `Hours of ${fmt(d.day, { weekday: "long", day: "numeric", month: "long" })}`) : ""}</div>
      </div>`;
  }).join("");
  return `<h2>${days.length}-day forecast</h2>
    <p class="muted under">Open a day to see its hours. Today counts from now on. The last number is the strongest gust, or the wind at the upper lifts if that is stronger.</p>
    <div class="days card">${rows}</div>`;
}

const altitudes = () => `<div class="bar"><div class="segment" role="group" aria-label="Altitude">${resort.bands.map((b, n) =>
  `<button data-band="${n}" aria-pressed="${n === state.band}">${metres(b.m)}<small>${b.name}</small></button>`).join("")}</div></div>`;

/* ---- Drawing ---- */
function draw() {
  if (!state.view) return;
  hideTip();
  const band = state.view.bands[state.band];
  if ($("strip")) state.scrolls = new Map([...document.querySelectorAll(".hours:not([hidden])")].map((el) => [el.id, el.scrollLeft]));
  const { scrolls } = state;
  const focus = document.activeElement?.closest?.("[data-band], [data-day]");
  const inBar = focus?.closest(".segment") ? ".segment " : focus?.dataset.band ? ".bands " : "";
  const find = focus && (focus.dataset.day ? `[data-day="${focus.dataset.day}"]` : `${inBar}[data-band="${focus.dataset.band}"]`);
  $("app").innerHTML = `${state.stale ? '<p class="notice bad">Couldn’t reach the weather service. This is the last saved forecast.</p>' : ""}
    ${state.tab === "now" ? `<div class="nowtop"><div id="mountain"></div>${groundPart(band)}</div>${nowPart(state.band)}`
      : `<section class="forecast" aria-label="Forecast">${altitudes()}${stripPart()}${daysPart(band)}</section>`}`;
  if (state.tab === "now") {
    $("mountain").replaceWith(mountain);
    fillMountain();
    if (!state.asked) { state.asked = true; startModel(); }
  }
  for (const el of document.querySelectorAll(".hours:not([hidden])")) {
    if (el.id !== "strip") widen(el);
    if (scrolls.has(el.id)) el.scrollLeft = scrolls.get(el.id); else if (el.id === "strip") toNow(el); else toHour(el, startOf(el));
  }
  if (find) document.querySelector(find)?.focus({ preventScroll: true });
  $("updated").textContent = `Updated ${localTime(resort.timezone, new Date(state.at)).slice(11)} ${resort.clock}`;
}
/** Shows one of the two tabs. */
function showTab(name) {
  if ($("strip")) state.scrolls = new Map([...document.querySelectorAll(".hours:not([hidden])")].map((el) => [el.id, el.scrollLeft]));
  state.tab = name;
  for (const tab of document.querySelectorAll("[role=tab]")) {
    const on = tab.dataset.tab === name;
    tab.setAttribute("aria-selected", on);
    tab.tabIndex = on ? 0 : -1;
    if (on) $("app").setAttribute("aria-labelledby", tab.id);
  }
  draw();
}
/** The hour an unfolded day opens on: the first full one after sunrise, or for today a few hours before now if that is later. */
function startOf(el) {
  const day = el.id.slice(2), { sun, today, now } = state.view, rise = sun[day]?.rise;
  const first = rise ? Math.ceil(minutes(rise) / 60) : 0;
  return day === today ? Math.max(first, +now.slice(11, 13) - LOOK_BACK) : first;
}
const toHour = (el, hour) => {
  const cells = [...el.querySelectorAll("thead tr:last-child th")];
  const at = cells.findIndex((c, i) => i && +c.dataset.hour === hour);
  if (at > 0) el.scrollLeft = cells[at].offsetLeft - cells[0].offsetWidth;
};
/** Makes the columns of a day wide enough that it can open on its first hour, with the night before to the left. */
function widen(el) {
  const left = 24 - startOf(el), room = el.clientWidth - el.querySelector("thead tr:last-child th").offsetWidth;
  el.style.setProperty("--col", `${Math.max(40, Math.ceil(room / left))}px`);
}
/** Scrolls the hours so that the view opens a few hours before now. */
function toNow(el) {
  const cells = [...el.querySelectorAll("thead tr:last-child th")];
  const now = cells.findIndex((c) => c.classList.contains("is-now"));
  if (now > 0) el.scrollLeft = cells[Math.max(1, now - LOOK_BACK)].offsetLeft - cells[0].offsetWidth;
}
function drawTheme() {
  const light = document.documentElement.dataset.theme === "light";
  $("theme").innerHTML = icon(light ? "moon" : "sun");
  $("theme").setAttribute("aria-label", light ? "Use the dark theme" : "Use the light theme");
  document.querySelector('meta[name="theme-color"]').content = light ? "#e9edf3" : "#36393f";
}

/* ---- The note itself ---- */
const tip = $("tip");
let tipFor = null;
function showTip(el) {
  hideTip();
  tipFor = el;
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
  if (el.matches("button")) el.setAttribute("aria-describedby", "tip");
  const a = el.getBoundingClientRect(), b = tip.getBoundingClientRect(), gap = 8;
  tip.style.left = `${Math.max(gap, Math.min(innerWidth - b.width - gap, a.left + a.width / 2 - b.width / 2))}px`;
  tip.style.top = `${a.top - b.height - gap > 0 ? a.top - b.height - gap : a.bottom + gap}px`;
}
function hideTip() {
  tipFor?.removeAttribute("aria-describedby");
  tipFor = null;
  tip.hidden = true;
}
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse") return;
  const el = e.target.closest("[data-tip]");
  if (el) { if (el !== tipFor) showTip(el); } else if (tipFor) hideTip();
});
document.addEventListener("focusin", (e) => { if (e.target.matches("[data-tip]:focus-visible")) showTip(e.target); });
document.addEventListener("focusout", hideTip);
document.addEventListener("click", (e) => { const el = e.target.closest("[data-tip]"); if (el) showTip(el); else hideTip(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideTip(); });
document.addEventListener("scroll", hideTip, { capture: true, passive: true });

/* ---- Loading ---- */
let loading = false;
async function load(force = false) {
  if (loading) return;
  loading = true;
  $("refresh").classList.add("busy");
  // The season and the station may fail on their own; the forecast still shows.
  const quiet = (promise) => promise.catch((error) => { console.warn(error); return null; });
  const season = quiet(loadSeason(resort)), station = quiet(loadRecorded(resort));
  try {
    const forecast = await loadForecast(resort, { force });
    const show = (past) => {
      state.at = forecast.at;
      state.stale = forecast.stale;
      state.view = build(resort, forecast.bands, past, localTime(resort.timezone), forecast.levels);
      draw();
    };
    if (!state.view) show(null);
    const [past, m] = await Promise.all([season, station]);
    state.station = m;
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
  model?.theme(theme);
});
$("tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (!tab || tab.dataset.tab === state.tab) return;
  showTab(tab.dataset.tab);
  try { history.replaceState(null, "", `#${state.tab}`); } catch { /* not allowed in some previews */ }
});
$("tabs").addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const other = document.querySelector("[role=tab][aria-selected=false]");
  other.click();
  other.focus();
});
// An open note closes with a click elsewhere or Escape.
const closeNotes = (keep) => document.querySelectorAll(".info[open]").forEach((el) => { if (el !== keep) el.open = false; });
document.addEventListener("click", (event) => closeNotes(event.target.closest(".info")));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeNotes(); });
$("app").addEventListener("click", (event) => {
  if (event.target.closest("#again")) return load(true);
  const fold = event.target.closest("#unfold");
  if (fold) {
    const open = fold.getAttribute("aria-expanded") !== "true";
    if (!open && resort.bands[state.band].folded) { state.band -= 1; draw(); } // the choice moves to the altitude that stays
    return unfold(open);
  }
  const look = event.target.closest("[data-look]");
  if (look) return model.look(look.dataset.look === "home" ? "home" : +look.dataset.look);
  const band = event.target.closest("[data-band]"), day = event.target.closest("[data-day]");
  if (band) {
    state.band = +band.dataset.band;
    save(`${resort.id}:band`, resort.bands[state.band].m);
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
showTab(state.tab);
load();
