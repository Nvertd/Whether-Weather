import { pane } from "./pane-46d902dbb2.js";
import { t, lang, gap as space, both, dateWords, shortDay as shortDate, setLanguage, LANGUAGES, CODES } from "./lang-c0a8f30c3c.js";
import { placeWords } from "./places-43f5709c4c.js";
import { RESORTS, openResort } from "./resorts-7a0dedf2b5.js";
import { loadForecast, loadSeason, loadSpread, loadRecorded, loadSnow, snowPlace, addDays } from "./api-1351289f89.js";
import { CHANGES } from "./changes-e2fa312c25.js";
import { localTime, momentOf as momentIn, offsetName, sameClock, zoneCode } from "./zones-0a0b4f3398.js";
import { build, recordedHour, gaugedHour, snowAt, amounts, mainType, parts, allParts, steps, DAY_ENDS } from "./model-453217b747.js";
import { reachAt } from "./temperature-4ea5f797fa.js";
import { icon, sky, notHere } from "./icons-91c7474d6d.js";
import { startSearch } from "./search-e0006a39ba.js";
import { load as loadPacked } from "./pack-a146277cbe.js";
import { about } from "./about-518e49ea2f.js";
import { keepFiles } from "./saving-775796dae0.js";
import { tempColor, windColor, tempInk, windInk, UV } from "./scales-253d9f60cc.js";
import { CHOICES, units, setUnit, unit, deg, metres, roughly, roughNumber, far, farNumber, farUnit, windNumber, snowAmount, rainAmount, snowNumber, rainNumber, depthIn, deep, clock, hourName } from "./units-f105caccd4.js";
import { moonEvents, moonHeight, moonPhase, sunAt, sunPath } from "./moon-492f299088.js";
import { loadLifts, unknownLifts, sourceOf } from "./lifts-c8eb4d118e.js";
import { liftPanel, liftCard, liftTag, liftTimes, showing, LIFT_COLORS } from "./liftview-2a3dcdfb3c.js";
import { wheelSideways } from "./wheel-b3f22357da.js";
import { addressOf, addressed } from "./address-37e86086b6.js";
import { ring, skyCircle, moonFace, phaseName, rainBars, typeBar, typeNumber, typeUnit, fallWords, depthChart } from "./gfx-930e86fcaf.js";

const LOOK_BACK = 4; // hours before now that today opens on
const HOURLY = 3; // days from today that show every hour
const $ = (id) => document.getElementById(id);
const read = (key) => { try { return localStorage.getItem(`weather:${key}`); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(`weather:${key}`, value); } catch { /* private window */ } };

let last = window.picked ?? read("last"); // the resort that the person opened last. `picked`: just now, by its address or in js/start.js
const resort = await openResort((RESORTS.find((r) => r.id === last) ?? RESORTS[0]).id);
if (window.picked) save("last", last = resort.id);
const bandAt = (m) => resort.bands.findIndex((b) => b.m === m);
const state = {
  hour: null, // the time that the slider shows, or null for now
  band: bandAt(resort.main), // each visit starts there
  open: null, // the date of the day that is unfolded
  tab: location.hash === "#cams" ? "cams" : "now", // each visit starts there, except from the link in js/cams.js
  searching: false, // the page of resorts is open
  shut: new Set(), // the tables of hours that show only the icons of their rows
  scroll: null, // how far the table of hours is scrolled
  view: null, station: null, // the recorded hours, once they are in
  snow: null, // the depth measured nearer to the resort than at the station
  spread: null, // how far apart the runs of the ensemble are
  waiting: true, // for both
  at: 0, stale: false,
};

/* ---- Words and numbers ---- */
const dash = "–";
const SIDES = [t("north"), t("north-east"), t("east"), t("south-east"), t("south"), t("south-west"), t("west"), t("north-west")];
const fmt = (day, options) => dateWords(new Date(`${day}T00:00Z`), { timeZone: "UTC", ...options });
const minutes = (time) => +time.slice(11, 13) * 60 + +time.slice(14, 16);

/* ---- Time ----
   Every time on the page is the device's. A tap on one tells what the clock at the resort shows then, unless that is the same. */
/** The moment of a time at the resort, like "2026-12-24T20:00". */
const momentOf = (time) => momentIn(resort.timezone, time);
const hereAt = (ms) => localTime(undefined, new Date(ms));
/** A moment in the resort's time with its zone, or nothing when the device's clock shows the same. */
const thereWords = (ms) => {
  if (sameClock(resort.timezone, ms)) return "";
  const there = localTime(resort.timezone, new Date(ms)), code = zoneCode(resort.timezone, ms), zone = offsetName(resort.timezone, ms);
  return `${there.slice(0, 10) === hereAt(ms).slice(0, 10) ? "" : `${fmt(there.slice(0, 10), { weekday: "short", day: "numeric", month: "short" })}${t(", ")}`}${clock(there)}${code ? ` ${code} (${zone})` : ` ${zone}`}`;
};
const zoneTip = (ms) => {
  const code = zoneCode(undefined, ms), zone = offsetName(undefined, ms);
  return `${resort.name}: ${thereWords(ms)}\n${t("This device")}: ${clock(hereAt(ms))}${code ? ` ${code} (${zone})` : ` ${zone}`}`;
};
/** A shown time that tells the resort's time on a tap. `inside` is for one within a button, which can't hold another. */
const zoned = (ms, words, inside = false) => (sameClock(resort.timezone, ms) ? words : `<span class="zoned" data-moment="${ms}"${inside ? "" : ' role="button" tabindex="0"'}>${words}</span>`);
/** A time of day at the resort today, like "16:30". */
const hourThere = (hour) => { const ms = momentOf(`${localTime(resort.timezone).slice(0, 10)}T${hour}`); return zoned(ms, clock(hereAt(ms)), true); };

/* ---- Notes that show on hover, focus or tap ---- */
const NOTES = {
  Wind: t("Forecast average for the whole resort, 10 m above the ground. Ridges can be windier and the valley calmer."),
  Fog: t("How likely this altitude is in cloud, up to 3 days ahead. A rough estimate from two weather models: in a test it missed more than half of the foggy hours, so a low number doesn’t promise a clear view."),
  "Dew point": t("The temperature at which this air turns damp. Close to the air temperature, expect fog, frost or cloud."),
  "Snow line": t("Snow falls above this altitude, rain below it."),
  get "Freezing level"() { return t("The altitude where the air is {zero}. It is colder above and warmer below. Worked out from the temperatures shown.", { zero: deg(0) }); },
  get Visibility() { return t("How far you can see, forecast as one value for the whole resort. Under {far} you can’t make out the next marker pole.", { far: far(200) }); },
  "UV index": t("How fast the sun burns skin. Snow reflects it, so expect more on the slopes."),
  Estimated: t("Estimated from this season’s snowfall, warmth and rain at this altitude. Natural snow only."),
};
const TYPES = [["snow", t("Snow")], ["mix", t("Slush")], ["rain", t("Rain")]];
const KEY = `<span class="colors">${TYPES.map(([kind, name]) => `<span><i class="p-${kind}"></i>${name}</span>`).join("")}</span>`; // what the bars are
const tens = (v) => Math.round(v / 10) * 10; // the fog estimate is no finer than this
const chip = (v, color, text) => `<span class="chip" style="--v:${color(v)}">${text}</span>`;
const tempChip = (v) => (v == null ? dash : chip(v, tempColor, deg(v)));
const tempCell = (v) => (v == null ? dash : chip(v, tempInk, deg(v)));
const windCell = (v, after = "") => (v == null ? dash : chip(v, windInk, windNumber(v) + after));
const windChip = (v, after = "") => (v == null ? dash : chip(v, windColor, windNumber(v) + after));

/* ---- Now ---- */
/** Where the sun and the moon are between their rises and sets, as a picture and as times of that day. `now` is a time at the resort, and `real` the same moment. */
function sunAndMoon(now, real) {
  const { sun } = state.view, today = now.slice(0, 10), ms = (t) => Date.parse(`${t}Z`); // all in the resort's own time
  const day = sun[today], at = ms(now), rise = ms(day.rise), set = ms(day.set), length = 864e5;
  const lastSet = ms(sun[addDays(today, -1)]?.set ?? day.set) - (sun[addDays(today, -1)] ? 0 : length);
  const nextRise = ms(sun[addDays(today, 1)]?.rise ?? day.rise) + (sun[addDays(today, 1)] ? 0 : length);
  const sunNow = at < rise ? { up: false, part: (at - lastSet) / (rise - lastSet) } : at < set ? { up: true, part: (at - rise) / (set - rise) } : { up: false, part: (at - set) / (nextRise - set) };

  const events = moonEvents(real - 26 * 36e5, real + 26 * 36e5, resort.at);
  const past = events.findLast((e) => e.at <= real), next = events.find((e) => e.at > real);
  const up = moonHeight(real, resort.at) >= 0;
  const phase = moonPhase(real), moonNow = { up, tip: phaseName(phase), phase, part: past && next ? (real - past.at) / (next.at - past.at) : 0.5 }; // near the poles it can stay up or down for days
  const local = (e) => localTime(resort.timezone, new Date(e.at));
  const todays = (rising) => events.find((e) => e.up === rising && local(e).startsWith(today)); // some days have no moonrise or no moonset
  const sunUp = momentOf(day.rise), sunDown = momentOf(day.set), moonUp = todays(true)?.at, moonDown = todays(false)?.at;
  const time = (at) => (at == null ? t("none") : line(clock(hereAt(at))));
  const there = (at) => {
    if (at == null) return t("none");
    const stamp = localTime(resort.timezone, new Date(at));
    return `${stamp.slice(0, 10) === hereAt(at).slice(0, 10) ? "" : `${fmt(stamp.slice(0, 10), { weekday: "short" })} `}${clock(stamp)}`;
  };
  const zone = (name) => { const code = zoneCode(name, real), off = offsetName(name, real); return code ? `${code} (${off})` : off; };
  const note = sameClock(resort.timezone, real) ? "" : `${resort.name}, ${zone(resort.timezone)}:\n${t("Sun")} ↑ ${there(sunUp)}  ↓ ${there(sunDown)}\n${t("Moon")} ↑ ${there(moonUp)}  ↓ ${there(moonDown)}\n${t("The box shows your device’s time, {zone}.", { zone: zone(undefined) })}`;
  const row = (cls, up, down, a, b) => `<span class="ends ${cls}"><span><span class="sr">${up} </span>↑ ${a}</span><span><span class="sr">${down} </span>↓ ${b}</span></span>`;
  return {
    picture: skyCircle((set - rise) / length, sunNow, moonNow, { sun: icon("sun"), moon: moonFace(phase) }),
    text: `<p class="allday"${tells(note)}>${row("sun", t("Sunrise"), t("Sunset"), time(sunUp), time(sunDown))}${row("moon", t("Moonrise"), t("Moonset"), time(moonUp), time(moonDown))}</p>`,
  };
}

/** The part of a box that shows a note wherever it is tapped. The words of `line` in it are underlined while the note is open. */
const tells = (note) => (note ? ` role="button" tabindex="0" data-tip="${note}"` : "");
const line = (words) => `<span class="line">${words}</span>`;
const tile = (cls, name, picture, text) => `<div class="tile ${cls}"><h3>${name}</h3>${picture}<p>${text}</p></div>`;
const tipTail = (h) => { const there = thereWords(h.ms); return there && t(". {time} at the resort", { time: there }); };
/** Rain and snow from the shown hour on: how much, how likely, and of what type. It goes under the snow. */
function rainPart(band, at) {
  const next = band.hours.slice(at, Math.min(lastIndex() + 1, at + 12));
  const title = next.length === 12 ? t("Rain or snow, next 12 hours") : next.length > 1 ? t("Rain or snow, last {n} hours of the forecast", { n: next.length }) : t("Rain or snow, last hour of the forecast");
  const total = allParts(next), all = total.snow + total.mix + total.rain, add = (key) => next.reduce((sum, h) => sum + (h.phase ? h[key] : 0), 0);
  const cm = add("snowCm"), mm = add("rainMm"), big = (number, of, words) => `<div><dd>${number} ${of}</dd><dt>${words}</dt></div>`;
  return `<div class="tile falling"><h3>${title}</h3>
    <dl class="sums">${cm >= 0.05 || mm < 0.05 ? big(cm < 0.05 ? 0 : snowNumber(cm), unit("snow"), t("new snow")) : ""}${mm >= 0.05 ? big(rainNumber(mm), unit("rain"), t("rain")) : ""}</dl>
    <span class="colors">${TYPES.map(([kind, name]) => `<span><i class="p-${kind}"></i>${name} <small class="n-${kind}">${typeUnit(kind)}</small> ${all < 0.05 ? "" : `<b>${total[kind] < 0.05 ? "0%" : `${Math.max(1, Math.round((total[kind] / all) * 100))}%`}</b>`}</span>`).join("")}</span>
    ${rainBars(next, tipTail)}</div>`;
}

/** What is measured and what is worked out in the temperature of now. */
function tempFrom({ m, now }) {
  const { station } = resort, read = state.station?.newest;
  if (!station || !read) return "";
  const at = momentOf(read.time), said = { temp: deg(read.temp, 1), place: station.name, height: metres(station.m), time: zoned(at, clock(hereAt(at))) }, height = metres(m);
  return t("<b>Measured:</b> {temp} in {place} ({height}) at {time}.", said) + space + (!now.read ? t("<b>At {height}:</b> the forecast.", { height })
    : reachAt(resort, m) > 0.5 ? t("<b>At {height}:</b> that reading, adjusted for the height with the forecast.", { height })
    : t("<b>At {height}:</b> mostly the forecast, because cold air in the valley often doesn’t reach this high.", { height }));
}

function nowPart(n) {
  const { bands, nowIndex, local, sun, today } = state.view, at = shownIndex(), isNow = at === nowIndex;
  const band = bands[n], h = band.hours[at], day = h.time.slice(0, 10), sunny = sun[h.local.slice(0, 10)];

  const uv = Math.round(Math.max(0, ...band.hours.filter((x) => x.time.startsWith(day)).map((x) => x.uv ?? 0)));
  const uvAt = UV.findIndex(([limit]) => uv < limit);
  const views = [[200, t("Fog")], [1000, t("Poor|visibility")], [10000, t("Fair|visibility")], [Infinity, t("Clear|visibility")]];
  const viewAt = h.visibility == null ? -1 : views.findIndex(([limit]) => h.visibility < limit);
  const steps = (list, at, color) => `<div class="steps">${list.map((_, i) => `<i class="${i === at ? "at" : ""}"${color ? ` style="--v:${color(i)}"` : ""}></i>`).join("")}</div>`;

  const circle = sunny && (isNow ? sunAndMoon(local, Date.now()) : sunAndMoon(h.local, h.ms));

  return `<section class="tilesec" aria-label="${t("More for this hour")}">
    <p class="muted">${t("{time} at {place}", { time: isNow ? t("Now") : zoned(h.ms, timeWords(h.time)), place: `${metres(band.m)}${t(", ")}${band.name}${band.lift ? ` (${band.lift})` : ""}` })}${isNow ? `<br>${tempFrom(band)}` : ""}</p>
    <div class="tiles">
      <div class="tile sunmoon"><h3>${t("Sun and moon")}</h3>${sunny ? circle.picture + circle.text : `<p>${dash}</p>`}</div>
      ${tile("", `${icon("cloud")}${t("Cloud cover")}`, ring(h.cloud), h.cloud == null ? dash : h.cloud < 20 ? t("Clear") : h.cloud < 60 ? t("Some cloud") : h.cloud < 90 ? t("Mostly cloudy") : t("Overcast"))}
      <div class="tile"${tells(NOTES["Dew point"])}><h3>${icon("water")}${t("Humidity")}</h3>${ring(h.rh)}<p>${line(t("Dew point"))} ${deg(h.dew)}</p></div>
      <div class="tile pair">
        <div${tells(NOTES.Visibility)}><h3>${line(t("Visibility"))}</h3>${steps(views, viewAt)}<p>${h.visibility == null ? dash : `${far(h.visibility)}${t(", ")}${views[viewAt][1].toLowerCase()}`}</p></div>
        <div${tells(NOTES["UV index"])}><h3>${line(t("UV index"))}${t(", ")}${day === today ? t("today") : fmt(day, { weekday: "short", day: "numeric" })}</h3>${steps(UV, uvAt, (i) => UV[i][2])}<p>${uv}${t(", ")}${UV[uvAt][1].toLowerCase()}</p></div>
      </div>
    </div>
  </section>`;
}

/* ---- The mountain at the hour of the slider ---- */
const meter = (name, value, part, cls) => `<span class="meter"><span>${name}</span><b>${value}</b><i class="${cls}${part == null ? " none" : ""}" style="--w:${part ?? 0}%"></i></span>`;
/** The hour that the boxes and the 3D view show, as a place in every band's `hours`, which the Forecast tab reads too. */
function shownIndex() {
  const { bands, nowIndex } = state.view, at = state.hour ? bands[0].hours.findIndex((h) => h.time === state.hour) : -1;
  if (at <= nowIndex) state.hour = null; // that hour has passed
  return Math.max(nowIndex, at);
}
/** Moves the Now tab to an hour, counted from now. */
function showHour(ahead) {
  const { bands, nowIndex } = state.view, hours = bands[0].hours;
  state.hour = ahead > 0 ? hours[Math.min(nowIndex + ahead, lastIndex())].time : null;
  hideTip();
  refreshNow();
}
/** Fills the Now tab again in place, so that its boxes can grow and shrink smoothly. */
function refreshNow() {
  const band = state.view.bands[state.band];
  fillMountain();
  document.querySelector(".ground").outerHTML = groundPart(band);
  document.querySelector(".ground").inert = lifts.open;
  document.querySelector(".tilesec").outerHTML = nowPart(state.band);
}
const lastIndex = () => state.view.bands[0].hours.findLastIndex((h) => h.temp != null);
const timeWords = (time) => `${fmt(time.slice(0, 10), { weekday: "short", day: "numeric", month: "short" })}${t(", ")}${clock(time)}`;
const SPANS = { 12: t("12h"), 24: t("24h"), 72: t("3d"), 168: t("7d"), 336: t("14d") }; // hours that the slider covers
const SPAN = 24;
let span = SPAN;
/** The Now tab carries the heading of its page, which must not say now when the slider is at another hour. */
function nameTab(words) {
  $("tab-now").setAttribute("aria-label", words);
  $("tab-now").querySelector(".full").textContent = words;
}
const rightNow = () => clock(localTime(undefined));
const nearestHour = () => Math.round(Date.now() / 36e5);
let hourOfNow = nearestHour(), loadedAt = Date.now(); // the station has a new reading every 10 minutes
setInterval(() => {
  if (document.visibilityState !== "visible" || !state.view || state.searching) return;
  if (hourOfNow !== nearestHour() || Date.now() - loadedAt > 15 * 60e3) { hourOfNow = nearestHour(); load(); } // now is at the next hour, so everything moves along
  if (!state.hour) sayWhen(Date.now(), t("Now, {time}", { time: rightNow() }));
}, 1000);
/** The words beside the slider. They change only when they have to, so that an open note stays. */
function sayWhen(ms, words) {
  const el = mountain.querySelector(".when"), html = zoned(ms, words);
  if (el.textContent !== words || !el.firstElementChild !== sameClock(resort.timezone, ms)) el.innerHTML = html; else if (el.firstElementChild) el.firstElementChild.dataset.moment = ms;
}
/** The button at the top of the screen, while the Now tab shows a later time. */
function showBack() {
  const on = Boolean(state.hour) && state.tab === "now" && !lifts.open;
  $("back").classList.toggle("on", on);
  mountain.classList.toggle("otherhour", on);
}
/** On phones that button starts on the upper right corner of the slider's box, where the credits make room for it, and stays at the top of the screen once the page is scrolled past it (.backbar in style.css). */
function placeBack() {
  const slider = mountain.querySelector(".time").getBoundingClientRect(), OVER = 3;
  if (slider.height) document.querySelector(".backbar").style.setProperty("--backat", `${Math.round(slider.top - $("app").getBoundingClientRect().top - $("back").offsetHeight - OVER)}px`);
  mountain.style.setProperty("--back", `${$("back").offsetWidth + 14}px`);
}
$("back").addEventListener("click", () => { showHour(0); $("time").focus({ preventScroll: true }); });
/** Fills the slider under the 3D view. */
function fillTime(ahead) {
  const { bands, nowIndex } = state.view, hours = bands[0].hours.slice(nowIndex, Math.min(lastIndex(), nowIndex + span) + 1), { time, ms } = hours[ahead], most = Math.max(1, hours.length - 1);
  const range = mountain.querySelector("#time"), words = ahead ? timeWords(time) : t("Now, {time}", { time: rightNow() });
  const at = `${fmt(time.slice(0, 10), { weekday: "short", day: "numeric" })}${t(", ")}${clock(time)}`;
  nameTab(!ahead || lifts.open ? t("The mountain now") : phone.matches ? at : t("The mountain, {time}", { time: at }));
  sayWhen(ahead ? ms : Date.now(), words);
  showBack();
  range.max = most;
  range.value = ahead;
  range.style.setProperty("--w", `${(ahead / most) * 100}%`);
  range.setAttribute("aria-valuetext", words);
  for (const button of mountain.querySelectorAll("[data-span]")) button.setAttribute("aria-pressed", +button.dataset.span === span);
  const every = span <= 12 ? 2 : span <= 24 ? 3 : span <= 72 ? 12 : 24;
  mountain.querySelector(".ticks").innerHTML = hours.map((h, i) => {
    const hour = +h.time.slice(11, 13), day = h.time.slice(0, 10);
    if (hour % every) return "";
    const name = hour ? hourName(h.time) : span <= 24 ? fmt(day, { weekday: "short" }) : `${span > 168 ? "" : `<small>${fmt(day, { weekday: "short" })} </small>`}${+day.slice(8)}`;
    return `<span class="${hour ? "" : "day0"}" style="left:${((i / most) * 100).toFixed(2)}%">${name}</span>`;
  }).join("");
}
// This part is made once and then only filled again, because the 3D view lives in it.
const mountain = document.createElement("section");
mountain.className = "mountain";
mountain.setAttribute("aria-label", t("The mountain"));
const info = (label, inside, cls = "") => `<details class="info ${cls}"><summary class="iconbtn" aria-label="${label}">${icon("info")}</summary><div class="note">${inside}</div></details>`;
const bandButton = (n) => {
  const b = resort.bands[n];
  return `<button class="band" data-band="${n}"><span class="who"><b></b><small>${b.name}</small>${b.known ? `<small class="known">${b.known}</small>` : ""}</span><span class="t"></span><span class="air"></span></button>`;
};
/** The labels from the top down. A folded altitude opens upward from a button on the box below it, and the button then belongs to it. */
const bandList = () => resort.bands.map((b, n) => {
  if (b.folded) return "";
  const up = resort.bands[n + 1];
  return up?.folded ? `<div class="stack"><div class="fold" id="fold" hidden>${bandButton(n + 1)}</div>
    <button class="unfold" id="unfold" aria-expanded="false" aria-controls="fold"><span class="upname"></span>${icon("chevron", "chev")}</button>${bandButton(n)}</div>` : bandButton(n);
}).reverse().join("");
/** A button in the 3D view that opens a few choices. */
const options = (id, name, art, role, list) => `<details class="info options" data-options="${id}"><summary class="iconbtn" aria-label="${name}">${icon(art)}</summary>
  <div class="note" role="group" aria-label="${name}"><b>${name}</b>${list.map(([key, value, words]) => `<button role="${role}" data-set="${key}" data-value="${value}"><i></i>${words}</button>`).join("")}</div></details>`;
mountain.innerHTML = `<div class="title"><h2 class="sr">${t("The mountain")}</h2>${info(t("About the mountain"), '<div class="about"></div>')}</div>
  <div class="scene solid loading empty">
    <div class="poster"></div><div class="wait" role="status"></div>
    <button class="tag tag-zero"></button><button class="tag tag-snow"></button><button class="tag tag-wind"></button>
    <button class="body" hidden></button>
    <div class="bands">${bandList()}</div>
    <div class="liftsync" role="status"></div><div class="ltags"></div><div class="liftcard" hidden></div>
    <button class="reset" aria-label="${t("Reset the view")}" inert>${icon("reset")}${t("Reset")}</button>
    <div class="views" hidden>
      ${resort.linked ? `<button class="iconbtn linkbtn" role="switch" data-set="linked" data-value="" aria-label="${t("Linked areas in color")}">${icon("halfpeak")}</button>` : ""}
      <button class="iconbtn viewmenu" aria-expanded="false" aria-controls="viewbody" aria-label="${t("View options")}">${icon("tune")}</button><div class="viewbody" id="viewbody">
      ${options("wind", t("Wind"), "wind", "radio", [["wind", "all", t("Arrow and label")], ["wind", "arrows", t("Arrow only")], ["wind", "off", t("Off")]])}
      <button class="iconbtn partbtn" role="switch" data-set="lines" data-value="" aria-label="${t("0° and snow line")}">${icon("levels")}<span>${t("0° and snow line")}</span></button>
      <button class="iconbtn partbtn" role="switch" data-set="sun" data-value="" aria-label="${t("Sun and its path")}">${icon("sun")}<span>${t("Sun and its path")}</span></button>
      <svg class="compass" viewBox="0 0 44 44" role="img" aria-label="${t("North")}"><g class="rose"><path d="M22 14l6 17-6-4-6 4z"/><text x="22" y="11">N</text></g></svg>
    </div></div>
    <div class="credits"><span>© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, Copernicus, ESA</span>${info(t("About the 3D model and its map data"), `<p>${t("Map data © {osm} contributors, Copernicus, ESA", { osm: '<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' })}</p><p class="credit"></p>`, "up")}</div>
  </div>
  <div class="time" role="group" aria-label="${t("Time shown on this page")}">
    <b class="when"></b>
    <div class="slide"><input type="range" id="time" min="0" step="1" value="0" aria-label="${t("Hour")}"><div class="ticks" aria-hidden="true"></div></div>
    <div class="segment spans" role="group" aria-label="${t("Time span of the slider")}">${Object.entries(SPANS).map(([hours, name]) => `<button data-span="${hours}">${name}</button>`).join("")}</div>
  </div>`;
new ResizeObserver(placeBack).observe(mountain);
let moving = false; // a drag sends more changes than the screen can draw
mountain.querySelector("#time").addEventListener("input", () => {
  if (moving) return;
  moving = true;
  requestAnimationFrame(() => { moving = false; showHour(+mountain.querySelector("#time").value); });
});
/** Opens or closes the altitude that is rarely open. */
function unfold(open) {
  const button = mountain.querySelector("#unfold");
  if (!button) return;
  button.setAttribute("aria-expanded", open);
  mountain.querySelector("#fold").hidden = !open;
  button.parentElement.classList.toggle("open", open);
  const up = resort.bands.find((b) => b.folded);
  button.querySelector(".upname").innerHTML = open ? `${t("Hide")}<span class="name"> ${metres(up.m)}</span>` : `${metres(up.m)}<span class="name">${t(", ")}${up.name}</span>`;
  model?.draw();
}
let model = null; // the running 3D view

/* ---- Lift status ---- */
const lifts = { open: false, data: null, others: new Map(), error: null, busy: false, picked: null };
const liftBox = document.createElement("section");
liftBox.className = "lifts";
liftBox.setAttribute("aria-label", t("Lift status"));
liftBox.inert = true;
/** A moment in words, with the day when it isn't today. */
function momentWords(iso) {
  const ms = Date.parse(iso), time = hereAt(ms), day = time.slice(0, 10);
  return zoned(ms, `${day === localTime(undefined).slice(0, 10) ? "" : `${fmt(day, { weekday: "short", day: "numeric", month: "short" })}${t(", ")}`}${clock(time)}`);
}
const RUNS = new Set(["OPERATING", "CLOSING", "OPERATION_SLOWED"]);
/** The lifts with their live status. Without a sync every status is unknown, and the lasting facts still show. */
function liftList() {
  const own = lifts.data?.lifts ?? unknownLifts(resort), had = new Set(own.map((l) => l.id)), near = neighbors();
  const list = [...own.map((l) => (near.length ? { ...l, of: resort.name } : l)), ...near.flatMap((r) => (lifts.others.get(r.id) ?? unknownLifts(r)).filter((l) => !had.has(l.id)).map((l) => ({ ...l, of: r.name })))];
  const now = localTime(resort.timezone);
  return list.map((l) => showing(l, now, l.updatedAt && localTime(resort.timezone, new Date(l.updatedAt))));
}
let near = []; // the linked resorts, once their areas have been in color
/** Loads the linked resorts when their areas are in color. */
async function meetNeighbors() {
  if (!resort.linked || !visible.linked || near.length) return;
  near = (await Promise.all(RESORTS.filter((r) => r.linked === resort.linked && r.id !== resort.id).map((r) => openResort(r.id)))).filter((r) => r.lifts);
  drawLifts();
}
/** The linked resorts whose lifts show too: those on the same mountain, while their areas are in color. */
const neighbors = () => (visible.linked ? near : []);
function drawLifts() {
  if (!resort.lifts) { liftBox.innerHTML = `<h2>${t("Lift status")}</h2>${notHere("lift")}`; return; }
  const list = liftList(), focus = document.activeElement?.closest?.("[data-lift]"), where = focus?.closest(".lifts, .ltags, .liftcard");
  const top = liftBox.scrollTop, chosen = list.find((l) => l.id === lifts.picked);
  liftBox.innerHTML = liftPanel(list, lifts, hourThere, sourceOf(resort));
  mountain.querySelector(".liftsync").innerHTML = liftTimes(lifts, momentWords);
  liftBox.scrollTop = top;
  const tags = mountain.querySelector(".ltags"), card = mountain.querySelector(".liftcard");
  tags.innerHTML = list.map(liftTag).join("");
  card.hidden = !chosen;
  if (chosen) card.innerHTML = liftCard(chosen, hourThere);
  // Two lifts can share a line in the model: one that runs is drawn last
  const lines = list.map((l, i) => ({ ...l, color: LIFT_COLORS[l.status], dashed: l.status === "UNKNOWN", tag: tags.children[i] }));
  model?.setLifts(lines.sort((a, b) => RUNS.has(a.status) - RUNS.has(b.status)), lifts.picked);
  if (where) (where.querySelector(`[data-lift="${focus.dataset.lift}"]`) ?? $("lifts")).focus({ preventScroll: true });
}
const KEEP = 15 * 60e3; // how long a status still counts when the lift map can't be reached
async function syncLifts() {
  if (!resort.lifts || state.tab !== "now" || state.searching || document.visibilityState !== "visible") return;
  lifts.busy = true;
  try { lifts.data = await loadLifts(resort); lifts.error = null; } catch (error) {
    console.warn(error);
    lifts.error = error;
    if (lifts.data && Date.now() - Date.parse(lifts.data.syncedAt) > KEEP) lifts.data = null;
  }
  await meetNeighbors().catch((error) => console.warn(error)); // the next sync tries again
  await Promise.all(neighbors().map(async (r) => { lifts.others.set(r.id, await loadLifts(r).then((d) => d.lifts, () => null)); }));
  lifts.busy = false;
  drawLifts();
}
/** Opens the lift view, or goes back to the weather. The lifts keep the color of their status in both. */
function showLifts(open) {
  lifts.open = open;
  lifts.picked = null;
  $("lifts").setAttribute("aria-pressed", open);
  mountain.classList.toggle("lifting", open);
  liftBox.parentElement?.classList.toggle("lifting", open);
  $("app").classList.toggle("lifts-open", open);
  for (const el of mountain.querySelectorAll(".bands, .time, .title .info, .views .options, .partbtn")) el.inert = open;
  mountain.querySelector(".ltags").inert = mountain.querySelector(".reset").inert = !open;
  liftBox.inert = !open;
  document.querySelector(".ground").inert = open;
  fillTime(shownIndex() - state.view.nowIndex);
  if (open) syncLifts(); // marks it as busy first
  drawLifts();
  model?.openLifts(open);
}
const pickLift = (id) => { lifts.picked = String(id) === String(lifts.picked) ? null : id; drawLifts(); };
mountain.querySelector(".scene").addEventListener("lift", (e) => pickLift(e.detail));
setInterval(syncLifts, 61e3);
document.addEventListener("visibilitychange", syncLifts);
// What the person chose to see in it.
const visible = { wind: ["arrows", "off"].find((v) => v === read("view:wind")) ?? "all", sun: (read("view:sun") ?? read("view:bodies")) === "on", lines: read("view:lines") !== "off", linked: read("view:linked") === "on" };
function drawSwitches() {
  for (const b of mountain.querySelectorAll("[data-set]")) b.setAttribute("aria-checked", b.dataset.value ? visible[b.dataset.set] === b.dataset.value : visible[b.dataset.set]);
  mountain.querySelector('[data-options="wind"]').classList.toggle("on", visible.wind !== "off");
}
const showParts = () => model?.show({ wind: visible.wind !== "off", labels: visible.wind === "all", sun: visible.sun, lines: visible.lines, others: visible.linked });
drawSwitches();

/** The sun at the hour shown, and right now when that is now. */
function skyAt(when) {
  const ms = when ?? Date.now(), sky = { sun: sunAt(ms, resort.at), path: sunPath(ms, resort.at) }, { height, azimuth } = sky.sun;
  const el = mountain.querySelector(".body");
  el.dataset.tip = t("Sun, {height}° above the horizon in the {side}. A mountain can still hide it.", { height: Math.round(height), side: SIDES[Math.round(azimuth / 45) % 8] });
  el.setAttribute("aria-label", t("Sun, {height}° up", { height: Math.round(height) }));
  return sky;
}

function fillMountain() {
  if (!state.view) return; // the 3D view can be ready before the forecast
  mountain.querySelector(".scene").classList.remove("empty");
  const { bands, nowIndex } = state.view, at = shownIndex(), h = bands[state.band].hours[at];
  bands.forEach((b, n) => {
    const x = b.hours[at], el = mountain.querySelector(`[data-band="${n}"]`), fog = x.fog == null ? null : tens(x.fog);
    el.setAttribute("aria-pressed", n === state.band);
    el.querySelector("b").textContent = metres(b.m);
    el.querySelector(".t").innerHTML = tempChip(x.temp);
    el.querySelector(".air").innerHTML = meter(t("Fog"), fog == null ? `<span class="long">${t("no estimate")}</span><span class="short">–</span>` : `${fog}%`, fog, "p-fog");
  });
  fillTime(at - nowIndex);
  unfold(resort.bands[state.band].folded || !$("fold")?.hidden); // the chosen altitude always shows
  const level = (cls, name, m, note) => {
    const el = mountain.querySelector(cls);
    el.hidden = m == null;
    if (m != null) el.innerHTML = `${name} <b>${roughly(m)}</b>`;
    el.dataset.tip = NOTES[note];
  };
  // A line that lies below the base is nowhere on the mountain, so it doesn’t show at all. js/mountain.js hides one above the top.
  const [line, freezing] = [h.line, h.freezing].map((m) => (m < bands[0].m ? null : m));
  level(".tag-snow", t("Snow<span class=\"long\">&nbsp;line</span>"), line, "Snow line");
  level(".tag-zero", `${deg(0)}${unit("temp").slice(1)}`, freezing, "Freezing level");
  const wind = h.wind == null ? null : { wind: h.wind, dir: h.dir }, blows = mountain.querySelector(".tag-wind");
  blows.hidden = !wind;
  if (wind) blows.innerHTML = `${t("Wind")} ${windChip(h.wind)} ${unit("wind")}`;
  blows.dataset.tip = NOTES.Wind;
  mountain.querySelector(".about").innerHTML = [
    at === nowIndex && tempFrom(bands[state.band]),
    { cls: "aboutfog", words: `${t("<b>Fog:</b> a full bar is 100%.")}${space}${NOTES.Fog}` }, // not on phones, which show no bar
    t("<b>Sun:</b> the dotted line is its way across the sky that day."),
    resort.lifts && t("<b>Lifts:</b> the colors show their status right now, whatever hour you choose. Gray means unknown."),
    t("<b>Slider:</b> changes the hour for everything on this page."),
    [measuredDepth(), resort.report && t("See also the {link}.", { link: `<a href="${resort.report}">${t("resort’s own report")}</a>` })].filter(Boolean).join(space),
  ].filter(Boolean).map((it) => (it.cls ? `<p class="${it.cls}">${it.words}</p>` : `<p>${it}</p>`)).join("");
  model?.update({ line, freezing, wind, sky: skyAt(at === nowIndex ? null : h.ms) });
}
/** The snow depth that someone or something measured nearest to the resort. */
function measuredDepth() {
  const near = state.snow, m = near ?? state.station?.latest;
  if (!m) return "";
  const at = momentOf(m.time), here = hereAt(at), values = { time: zoned(at, clock(here)), depth: snowAmount(m.depth) };
  if (!near) return t("<b>Snow depth measured</b> in {place} ({height}) at {time}: <b>{depth}</b>.", { ...values, place: resort.station.name, height: metres(resort.station.m) });
  const words = t("<b>Snow depth measured</b> by the {center} in Hasuike ({height}), {day}, {time}: <b>{depth}</b>.", { ...values, center: `<a href="${snowPlace(resort).link}">${t("visitor center")}</a>`, height: metres(snowPlace(resort).m), day: fmt(here.slice(0, 10), { weekday: "short", day: "numeric", month: "short" }) });
  return near.new3 == null || near.new7 == null ? words : words + space + t("New snow there: {few} in 3 days, {week} in 7 days.", { few: snowAmount(near.new3), week: snowAmount(near.new7) });
}
/** What this browser is, in short, for the note that 3D couldn't start. */
function browserFacts() {
  let gl;
  try { gl = document.createElement("canvas").getContext("webgl2") ? "yes" : "no"; } catch (error) { gl = error.message; }
  const { userAgent } = navigator, version = /Version\/([\d.]+)/.exec(userAgent)?.[1] ?? /Chrome\/(\d+)/.exec(userAgent)?.[1] ?? "?";
  return `WebGL 2: ${gl}, ${/iPhone|iPad|Android|Windows|Mac|Linux/.exec(userAgent)?.[0] ?? "browser"} ${version}, page version ${document.querySelector('meta[name="version"]')?.content || "?"}`;
}
let shownForecast;
const forecastShown = new Promise((done) => { shownForecast = done; }); // or it failed
/** The map credit shows in full first and then folds into its info button. OpenStreetMap's guidelines allow that after five seconds. */
const CREDIT = 6000;
function foldCredit() {
  if (document.visibilityState !== "visible") { document.addEventListener("visibilitychange", foldCredit, { once: true }); return; }
  setTimeout(() => mountain.querySelector(".credits").classList.add("folded"), CREDIT);
}
/** Without the 3D view, its labels are a list. */
function listOnly() {
  const scene = mountain.querySelector(".scene");
  scene.classList.remove("solid", "loading");
  scene.querySelector(".wait")?.remove();
  mountain.querySelector(".views").hidden = mountain.querySelector(".credits").hidden = true;
}
let shownModel = () => {}, modelDone = null; // set when the 3D view starts, and done when it stands or has failed
async function startModel() {
  if (!resort.model) { listOnly(); mountain.querySelector(".scene").insertAdjacentHTML("afterbegin", notHere("peak", t("3D view"))); return; }
  modelDone = new Promise((done) => { shownModel = done; });
  const scene = mountain.querySelector(".scene"), wait = scene.querySelector(".wait");
  let step = t("loading the 3D program");
  const say = (now) => { step = now; };
  wait.textContent = t("Loading the 3D view…");
  const slow = setTimeout(() => { wait.textContent = t("Still {step}. This can take a while on a slow connection.", { step }); }, 8000);
  const start = async (plain) => {
    const file = loadPacked(resort.model); // at the same time as the program
    file.catch(() => {}); // startMountain tells
    import("./three-60d70deb82.js"); // mountain.js asks for it, but only once it is here itself
    const { startMountain } = await import("./mountain-f1615fcee4.js");
    await file.catch(() => {});
    await Promise.race([forecastShown, new Promise((go) => setTimeout(go, 4000))]); // building takes a slow phone a second, and the numbers come first
    return startMountain(scene, resort, file, { step: say, plain });
  };
  let stopped = null; // the step of the first failure, which tells more than the second
  try {
    model = await start(false).catch((error) => {
      console.warn(error);
      stopped = step;
      return start(true).catch(() => { throw error; }); // once more, asking less of the phone
    });
    scene.classList.remove("loading");
    wait.remove();
    mountain.querySelector(".views").hidden = false;
    foldCredit();
    setTimeout(() => scene.querySelector(".poster").remove(), 600); // it has faded by then
    mountain.querySelector(".credit").textContent = `${model.copyright} ${t("Heights are exaggerated.")}`;
    model.theme(document.documentElement.dataset.theme);
    showParts();
    fillMountain();
    drawLifts();
    if (lifts.open) model.openLifts(true);
    scene.view3d = model; // for tune.html, which sets the first view and the arrow by hand
  } catch (error) { // the labels become a list, with the reason above it
    console.warn(error);
    model = null;
    listOnly();
    for (const canvas of scene.querySelectorAll("canvas")) canvas.remove();
    scene.prepend(wait);
    wait.innerHTML = `<b>${t("The 3D view couldn’t start.")}</b> <button data-reload>${t("Try again")}</button><small></small>`;
    wait.querySelector("small").textContent = `${t("It stopped while {step}: {error}.", { step: stopped ?? step, error: String(error?.message ?? error).replace(/\.+$/, "") })} ${browserFacts()}`;
  } finally { clearTimeout(slow); shownModel(); }
}

const shortLabel = (day) => (lang === "en" ? fmt(day, { day: "numeric", month: "short" }) : shortDate(day));
function groundPart(band) {
  const { nowIndex, now, today } = state.view, at = shownIndex(), isNow = at === nowIndex, { hours } = band, s = snowAt(band, at), shownDay = hours[at].time.slice(0, 10);
  const most = Math.max(10, s.new7d);
  const fell = [[t("3 days"), s.new72], [t("7 days"), s.new7d]].map(([name, v]) =>
    `<div><dt>${name}</dt><dd><i class="depth" style="--w:${((v / most) * 100).toFixed(0)}%"></i><span>${snowAmount(v)}</span></dd></div>`).join("");
  let chart = "";
  if (s.surface) {
    // One point a day, at the shown hour of the day.
    const points = hours.filter((h) => h.time.slice(11, 13) === hours[at].time.slice(11, 13) && h.depth != null)
      .map((h) => {
        const day = h.time.slice(0, 10), here = h === hours[at];
        return { v: depthIn(h.depth), here, day, label: here ? (isNow ? t("Now") : fmt(day, { weekday: "short", day: "numeric" })) : new Date(day).getUTCDay() === 1 && Math.abs(Date.parse(day) - Date.parse(shownDay)) > (phone.matches ? 3.5 : 1.5) * 864e5 ? shortLabel(day) : "",
          tip: `${fmt(day, { weekday: "short", day: "numeric", month: "short" })}: ${(h.time > now && !(here && isNow) ? t("about {depth} expected", { depth: `${deep(h.depth)} ${unit("snow")}` }) : t("about {depth}", { depth: `${deep(h.depth)} ${unit("snow")}` }))}` };
      });
    chart = `<figure><figcaption>${t("Depth, past week and next two")}</figcaption>${depthChart(points, points.findIndex((p) => p.day === today), points.findIndex((p) => p.here), ...(phone.matches ? [Math.max(200, innerWidth - 132), 92] : []))}</figure>`;
  }
  return `<section class="ground" aria-label="${t("Snow on the ground")}">
    <h2>${isNow ? t("Snow in the last 24 hours") : t("Snow in the 24 hours before")}</h2>
    <p class="muted at">${isNow ? "" : `${zoned(hours[at].ms, timeWords(hours[at].time))}${t(", forecast. ")}`}${metres(band.m)}${t(", ")}${band.name}</p>
    <div class="deeprow">
      <p class="deep">${snowNumber(s.new24)} <small>${unit("snow")}<button class="est" data-tip="${NOTES.Estimated}" aria-label="${t("About these amounts")}">${icon("info")}</button></small></p>
      ${s.surface ? `<div><h3>${s.surface.label}</h3><p class="muted">${s.surface.why.replace("#", snowAmount(s.surface.cm ?? 0))}${s.surface.thin ? space + t("Less than {depth} of natural snow lies on the ground.", { depth: snowAmount(20) }) : ""}</p></div>`
        : `<p class="muted">${t("No depth estimate, because the season’s past weather didn’t load. Refresh to try again.")}</p>`}
    </div>
    <div class="snowpast"><div><h3>${phone.matches ? t("Past snow") : t("Snow over the past")}</h3>
    <dl class="fell">${fell}</dl></div>
    ${chart}</div>
    ${rainPart(band, at)}
  </section>`;
}

/* ---- Hours ---- */
/**
 * All days as one table, so that one can slide from a day into the next. Before now it shows only what the station recorded,
 * and says why where it has nothing. From now on it shows the forecast for the chosen altitude: hours for the first days, then longer steps.
 */
function hoursTable(id) {
  const { bands, nowIndex } = state.view, { station, gauge } = resort, s = station, band = bands[state.band];
  const beside = gauge && station.far && bands.reduce((a, b) => (Math.abs(b.m - gauge.m) < Math.abs(a.m - gauge.m) ? b : a)); // the altitude nearest to the gauge: its past forecast tells rain from snow where the station is too far below
  const got = (h, i) => { const read = state.station?.hours[h.local]; return !station ? null : gauge ? gaugedHour(read, station.m, state.station?.gauge?.hours[h.local], gauge.m, beside ? beside.hours[i] : read) : recordedHour(read, station.m); };
  const hours = band.days.flatMap((d, n) => {
    const first = n ? d.first : Math.max(0, Math.min(d.first, nowIndex - LOOK_BACK)), listed = band.hours.slice(first, d.first + d.hours.length), size = stepOf(n);
    const list = size > 1 ? steps(listed, size).map((h) => ({ h, past: false, now: false, got: null })) : listed.map((h, i) => {
      const past = first + i < nowIndex;
      return { h, past, now: first + i === nowIndex, got: past ? got(h, first + i) : null };
    });
    list[0].starts = n;
    return list;
  });
  const classes = hours.map(({ h, past, now }, i) => [h.day ? "day-h" : "night-h", now ? "is-now" : past ? "past" : "", i && h.time.slice(0, 10) !== hours[i - 1].h.time.slice(0, 10) ? "newday" : "", h.until ? "wide" : ""].join(" ").trim());
  const none = `<span class="none">${dash}</span>`;
  const when = (h) => (h.until ? t("{from} to {to}", { from: clock(h.time), to: clock(h.until) }) : clock(h.time));
  const split = hours.filter((x) => x.past).length, ahead = hours.length - split;
  const missing = (art, words, tip) => `<span class="gap" data-tip="${tip}">${icon(art)}<span class="sr">${words}</span></span>`;
  /** Why an hour has no reading. */
  const gap = (h) => {
    const why = state.station?.gaps[h.local], at = clock(h.time);
    return why === "lost" ? missing("refresh", t("didn’t load"), t("The reading for {time} didn’t load. Refresh to try again.", { time: at }))
      : why === "late" ? missing("clock", t("not in yet"), t("The reading for {time} isn’t published yet.", { time: at }))
      : missing("close", t("no reading"), t("No valid reading from {place} for {time}.", { place: station?.name, time: at }));
  };
  const loaded = !split || Boolean(state.station); // until then, one cell stands for the past of a measured row
  const waiting = `<td colspan="${split}" class="blank"><span>${!station ? t("Unavailable for now") : state.waiting ? t("Loading…") : `${t("Didn’t load.")} <button data-retry aria-label="${t("Load the recorded values again")}">${t("Retry")}</button>`}</span></td>`;
  /** `ahead` draws a forecast hour, `before` a recorded one. Without `before`, the station never measures it, and past hours show the forecast there was. */
  const row = (name, ahead, before, rowCls = "") => `<tr class="${rowCls}"><th scope="row">${name}</th>${!loaded && before ? waiting : ""}${hours.map(({ h, past, got }, i) =>
    (past && before && !loaded ? "" : `<td class="${classes[i]}">${past && before ? (got ? before(got, h) : gap(h)) : h.temp == null ? "" : ahead(h, i)}</td>`)).join("")}</tr>`;
  /** The likely lowest and highest temperature in two rows. An hour with only one, recorded or forecast, fills both. */
  const temps = () => {
    const wasTemp = (r, h) => {
      if (r.temp == null) return gap(h);
      const words = [`${recorded(h)} (${metres(s.m)}): ${deg(r.temp, 1)}${t(".")}`, h.read && t("At {height}, with the forecast: {temp}.", { height: metres(band.m), temp: deg(h.temp, 1) }), t("The forecast alone: {temp}.", { temp: deg(h.model ?? h.temp) })];
      return `<span data-tip="${words.filter(Boolean).join(space)}">${tempCell(h.read ? h.temp : r.temp)}</span>`;
    };
    const edge = (key) => ({ h }, i) => {
      const values = { time: when(h), low: deg(h.likely.low), high: deg(h.likely.high), temp: deg(h.temp) };
      return `<td class="${classes[i]}"><span data-tip="${h.until ? t("{time}: probably {low} to {high}. Forecast: {temp} on average.", values) : t("{time}: probably {low} to {high}. Forecast: {temp}.", values)}">${tempCell(h.likely[key])}</span></td>`;
    };
    const lowest = edge("low"), highest = edge("high");
    const cells = hours.map((x, i) => {
      if (x.past && !loaded) return "";
      if (x.h.likely) return highest(x, i);
      return `<td rowspan="2" class="${classes[i]} both">${x.past ? (x.got ? wasTemp(x.got, x.h) : gap(x.h)) : x.h.temp == null ? "" : tempCell(x.h.temp)}</td>`;
    }).join("");
    return `<tr class="temp"><th scope="row">${head("tempmax", t("Max"), unit("temp"), t("Highest likely temperature"))}</th>${loaded ? "" : waiting.replace("<td", '<td rowspan="2"')}${cells}</tr>
      <tr class="temp"><th scope="row">${head("tempmin", t("Min"), unit("temp"), t("Lowest likely temperature"))}</th>${hours.map((x, i) => (x.h.likely ? lowest(x, i) : "")).join("")}</tr>`;
  };
  const speed = unit("wind");
  const recorded = (h, place = station) => t("{time}, recorded at {place}", { time: clock(h.time), place: place.name });

  const total = (x) => { const p = parts(x); return p.snow + p.mix + p.rain; };
  const tops = Object.fromEntries([[1, 4], [6, 12], [12, 18]].map(([size, least]) => [size, Math.max(least, ...hours.filter(({ h }) => (h.span ?? 1) === size).map(({ h, past, got }) => total(past ? got ?? {} : h)))])); // cm of snow and mm of rain that fill the column, for each length of step
  /** The bar of an hour with the amount of its main type on top, in the color of the type. A recorded zero is "0", because it is not a gap. */
  const bar = (x, tip, zero = "") => {
    const p = parts(x), top = tops[x.span ?? 1], most = mainType(x);
    return `<span class="col" data-tip="${tip}">${!x.phase ? zero && `<b>${zero}</b>` : `<b class="n-${most.kind}">${typeNumber(most)}</b>${TYPES.map(([kind]) => (p[kind] >= 0.05 ? `<i class="p-${kind}" style="--h:${(p[kind] / top).toFixed(3)}"></i>` : "")).join("")}`}</span>`;
  };
  const gale = Math.max(40, ...hours.flatMap(({ h, past, got }) => [h.gust ?? 0, (past && station ? got?.wind : h.wind) ?? 0])); // km/h that fill the column
  /**
   * One bar: the speed is its lower part and the gusts reach above it. Both numbers stand on top, the gusts with a G, and the way the wind blows under it.
   * The two come from different sources, so a gust can be missing or no higher than the speed. Then the bar is the speed alone.
   * The station records the speed but no gusts, which stay the past forecast.
   */
  const wind = (h, i) => {
    const { past, got } = hours[i], own = past && station, { wind: v = null, dir = null } = own ? got ?? {} : h;
    const gust = h.gust != null && windNumber(h.gust) > windNumber(v ?? 0) ? h.gust : null;
    const piece = (of, kind) => (of > 0 ? `<i class="w-${kind}" style="--h:${(of / gale).toFixed(3)}"></i>` : "");
    const from = dir == null ? "" : t(" from the {side}", { side: SIDES[Math.round(dir / 45) % 8] }), gusts = gust != null && `${windNumber(gust)} ${speed}`;
    const words = [v != null && `${own ? recorded(h) : when(h)}: ${t("wind {speed}", { speed: `${windNumber(v)} ${speed}` })}${from}`,
      gusts && (v == null ? `${when(h)}: ` : "") + (own ? t("gusts {speed} in the past forecast", { speed: gusts }) : t("gusts {speed}", { speed: gusts }))].filter(Boolean).join(t(", "));
    const under = v == null ? (own && state.station ? gap(h) : "") : dir == null ? "" : icon("arrow", "arrow", `rotate:${Math.round(dir + 180) % 360}deg`);
    return `<span class="fall"><span class="col gale" data-tip="${words}">${v == null ? "" : `<b>${windNumber(v)}</b>`}${gust == null ? "" : `<b>G${windNumber(gust)}</b>${piece(gust - (v ?? 0), "gust")}`}${piece(v ?? 0, "speed")}</span></span><span class="odds">${under}</span>`;
  };
  const picture = (a, w, time) => `<span data-tip="${time}: ${w}">${icon(a)}<span class="sr">${w}</span></span>`;
  const pair = ([art, words]) => [art, t("{sky}, past forecast. No rain or snow recorded", { sky: words })];
  const pastSky = (r, h) => {
    if (r.phase) return picture(sky(r.phase)[0], t("{amounts}, from the recorded amounts", { amounts: fallWords(r) }), clock(h.time));
    if (!h.day) return h.cloud == null ? none : picture(...pair(sky(null, h.code >= 50 ? 3 : h.code, false)), clock(h.time)); // it can't see clouds at night
    if (r.sun == null) return gap(h);
    return picture(r.sun >= 0.7 ? "sun" : r.sun >= 0.2 ? "partly" : "cloud", t("{n} minutes of sunshine recorded", { n: Math.round(r.sun * 60) }), clock(h.time));
  };

  const days = [...new Set(hours.map(({ h }) => h.time.slice(0, 10)))];
  const corner = `<td class="corner" rowspan="2"><button class="iconbtn" data-names aria-label="${t("Names of the rows")}" aria-expanded="${!state.shut.has(id)}">${icon("chevron")}</button></td>`;
  const zone = (count, cls, text) => (count ? `<th colspan="${count}" class="${cls}"><span>${text}</span></th>` : "");
  const zones = `<tr class="zones">${zone(split, "zone-past", t("Past"))}${zone(ahead, "zone-next", t("Forecast, {height}", { height: metres(band.m) }))}</tr>`;
  const heads = `<tr class="dates">${corner}${days.map((day, i) =>
    `<th colspan="${hours.filter(({ h }) => h.time.startsWith(day)).length}" class="${i ? "newday" : ""}"><span>${shortDate(day)} <small>${day === state.view.today ? t("Today") : fmt(day, { weekday: "short" })}</small></span></th>`).join("")}</tr>`;

  const falls = (x, tip, chance = "", zero = "") => `<span class="fall">${bar(x, tip, zero)}</span><span class="odds">${chance}</span>`;
  /** The name of a row: a picture, a short word and the unit, on one line. `full` is for screen readers. */
  const head = (art, word, of = "", full = word) => `<span class="sr">${full}${of ? `, ${of}` : ""}</span><span class="rowname" aria-hidden="true">${art ? icon(art) : ""}<span>${word}</span>${of ? `<small>${of}</small>` : ""}</span>`;
  const rows = [
    row(head("cloud", t("Weather")), (h) => picture(...sky(h.phase, h.code, h.day), when(h)), pastSky),
    temps(),
    row(head("body", t("Feels"), "", t("Feels like")), (h) => tempCell(h.feels)),
    row(head("drop", t("Precip."), "", t("Precipitation: snow in {snow}, slush and rain in {rain}, and its chance in percent", { snow: unit("snow"), rain: unit("rain") })) + `<small class="measures" aria-hidden="true">${TYPES.map(([kind, name]) => `<b class="n-${kind}">${name} ${typeUnit(kind)}</b>`).join("")}</small><small class="measures oddsname" aria-hidden="true">${t("Chance %")}</small>`,
      (h) => falls(h, `${when(h)}: ${fallWords(h)}`, h.chance == null ? "" : `<span class="n-${mainType(h)?.kind ?? "none"}">${h.chance}</span>`),
      (r, h) => (r.mm == null && !r.rose ? gap(h) : falls(r, `${recorded(h, r.gauged ? gauge : station)}: ${r.phase ? `${fallWords(r)}${r.rose || amounts(r).snow == null ? "" : t(". Depth worked out from the recorded water and temperature")}` : t("no rain or snow")}`, "", "0")), "falls"),
    hours.some(({ h }) => h.fog != null) ? row(head("fog", t("Fog"), "%", t("Chance of fog")), (h) => (h.fog == null ? none
      : `<span class="chip fogchip" style="--f:${tens(h.fog)}%" data-tip="${t("Fog at {height}, {time}: about {n}%, from two weather models", { height: metres(band.m), time: when(h), n: tens(h.fog) })}">${tens(h.fog)}</span>`)) : "",
    row(head("eye", t("View"), farUnit(), t("Visibility")), (h) => (h.visibility == null ? none : farNumber(h.visibility))),
    row(`${head("wind", t("Wind"), speed, t("Wind speed and gusts"))}<small class="measures" aria-hidden="true"><i class="w-speed"></i>${t("speed")}<br><i class="w-gust"></i>${t("gusts (G)")}</small>`, wind, null, "falls windy"),
    row(head("peak", t("Snow line"), unit("height")), (h) => (h.line == null ? dash : h.line < bands[0].m ? t("base") : h.line > bands.at(-1).m ? t("top+") : roughNumber(h.line)), undefined, "lines"),
  ].join("");
  return `<table${hours[0].h.time.endsWith("00") ? "" : ' class="halves"'}>
    <caption class="sr">${t("The weather of {n} days, by the hour and later in longer steps", { n: band.days.length })}</caption>
    <thead>${heads}${zones}<tr><th scope="row">${head("clock", t("Hour"))}</th>${hours.map(({ h, now, starts }, i) => `<th scope="col" data-time="${h.time}"${starts == null ? "" : ` data-starts="${starts}"`} class="${classes[i]}"><span>${zoned(h.ms, now ? t("Now") : h.until ? `${hourName(h.time)}–${hourName(h.until)}` : hourName(h.time), true)}</span></th>`).join("")}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

/** How to read the forecast: the rows of the table in their order, and then the rest. */
function forecastNote() {
  const s = resort.station, part = (art, name, words) => `<dt>${art ? icon(art) : ""}${name}</dt><dd>${words}</dd>`;
  const [snow, rain] = [unit("snow"), unit("rain")], evening = clock(`${DAY_ENDS}:00`), where = s && { place: s.name, height: metres(s.m) };
  return `<dl class="guide">
    ${part("clock", t("Hour"), t("Columns are 1 hour for 3 days, then 6, and 12 in the second week. Longer ones show total rain and snow, the lowest Feels and View, the average snow line, and the highest chance, fog, wind and gusts."))}
    ${part("temp", t("Max and Min"), [state.spread ? t("8 in 10 results of the European ensemble forecast fall between them.") : t("The air near the ground."), t("Violet and blue are below freezing, gray is around it, yellow is above."), resort.history && t("Near the base, corrected by the forecast’s usual error in past winters.")].filter(Boolean).join(space))}
    ${part("body", t("Feels"), t("On bare skin, with wind and damp."))}
    ${part("drop", t("Precip."), `${KEY} <br>${t("New snow in {snow}, rain and slush (snow mixed with rain, as water) in {rain}. The number is the main type. Snow depth is estimated from water and temperature, before it settles.", { snow, rain })}`)}
    ${part("", t("Chance"), t("Of any rain or snow."))}
    ${part("fog", t("Fog"), t("A rough chance of cloud at this altitude, from two weather models, for 3 days. In a test it missed more than half of the foggy hours."))}
    ${part("eye", t("View"), t("How far you can see, one value for the whole resort. Under {far} you can’t make out the next marker pole.", { far: far(200) }))}
    ${part("wind", t("Wind"), `<span class="colors"><span><i class="w-speed"></i>${t("Speed")}</span><span><i class="w-gust"></i>${t("Gusts (G)")}</span></span> <br>${t("10 m above the ground, one value for the whole resort. Ridges can be windier. The arrow points where it blows to. From about {speed}, chairlifts commonly run with caution and some close.", { speed: `${windNumber(54)} ${unit("wind")}` })}`)}
    ${part("peak", t("Snow line"), t("Snow above it, rain below. “Base” means snow all the way down."))}
  </dl>
  <h3>${t("Good to know")}</h3>
  <dl class="guide">
    ${part("", t("Days"), [t("Tap a day for its hours, slide the table for other days."), sameClock(resort.timezone, state.at) ? t("A day’s snow and rain run from {time} the evening before to {time}, the table from midnight to midnight.", { time: evening }) : t("A day’s snow and rain run from {time} the evening before to {time}, resort time, the table from midnight to midnight.", { time: evening }), t("Today’s chance is for the hours still to come. Wind is the strongest hour, without gusts.")].join(space))}
    ${part("", t("Before Now"), s ? [...(resort.gauge ? [t("Rain is measured at {place} ({height}), nearer to the slopes.", { place: resort.gauge.name, height: metres(resort.gauge.m) }), t("Snow, slush and wind speed are measured at {place} ({height}), the nearest station.", where)] : [t("Rain, snow and wind speed are measured at {place} ({height}), the nearest station.", where)]), resort.history ? t("Temperature is its reading, adjusted to your altitude with the forecast.") : t("Temperature is its reading."), t("Past snow is how much the depth there grew, or estimated from the water. The rest is the past forecast.")].join(space) : t("No station near this resort is connected, so there are no measured values. The rest is the past forecast."))}
    ${s ? part("", t("Missing readings"), t("{late} not published yet, {lost} didn’t load, {bad} not valid.", { late: icon("clock"), lost: icon("refresh"), bad: icon("close") })) : ""}
  </dl>`;
}
/* ---- 14 days ---- */
/** How many hours one column stands for on day `i`: today and the next two hour by hour, then every 6 hours, and every 12 in the second week. */
const stepOf = (i) => (i < HOURLY ? 1 : i < 7 ? 6 : 12);
function daysPart(band) {
  const days = band.days, at = days.findIndex((d) => d.day === state.open);
  const most = Math.max(10, ...days.map((d) => d.parts.snow + d.parts.mix + d.parts.rain)); // cm of snow and mm of rain that fill the bar
  const coldest = Math.min(...days.map((d) => d.low ?? 0)), warmest = Math.max(...days.map((d) => d.high ?? 0)), wide = Math.max(1, warmest - coldest);
  const place = (t) => +(((t - coldest) / wide) * 100).toFixed(1);
  /** A bar from the lowest to the highest temperature, on one scale for all days, in the colors of the temperatures it crosses. The fine line marks freezing, and today's dot the temperature right now. */
  const range = ({ low, high }, now) => {
    if (low == null) return '<span class="range"></span>';
    const colors = [0, 0.25, 0.5, 0.75, 1].map((f) => tempInk(low + (high - low) * f)).join(", ");
    return `<span class="range"><b><span class="sr">${t("lowest likely")} </span>${deg(low)}</b><span class="track" aria-hidden="true">${coldest < 0 && warmest > 0 ? `<u style="left:${place(0)}%"></u>` : ""}<i style="left:${place(low)}%;right:${(100 - place(high)).toFixed(1)}%;background:linear-gradient(90deg, ${colors})"></i>${now == null ? "" : `<s style="left:clamp(${place(low)}% + 4px, ${place(now)}%, ${place(high)}% - 4px)"></s>`}</span>${now == null ? "" : `<span class="sr">${t("now {temp}", { temp: deg(now) })}, </span>`}<b><span class="sr">${t("highest likely")} </span>${deg(high)}</b></span>`;
  };
  const rows = days.map((d, i) => {
    const open = i === at;
    const [art, words] = sky(d.kind, d.sky, d.light);
    const made = both([d.snowCm >= 0.05 && t("{amount} of snow", { amount: snowAmount(d.snowCm) }), d.rainMm >= 0.1 && t("{amount} of rain", { amount: rainAmount(d.rainMm) })]);
    const main = d.snowCm >= d.rainMm ? `${snowNumber(d.snowCm)} ${unit("snow")}` : `${rainNumber(d.rainMm)} ${unit("rain")}`; // one number: the larger of the two, because cm of snow and mm of rain can't be added up
    const much = d.wet ? `<span class="much" title="${made}">${typeBar(d.parts, most, d.gone)}<small aria-hidden="true">${main}</small><span class="sr">${made}</span></span>` : '<span class="much"></span>';
    return `<div class="dayrow">${i === 7 ? `<div class="later"><h3>${t("Second week")}</h3><p>${t("Only a trend. Amounts and timing will change.")}</p></div>` : ""}
      <button class="day${d.wet ? " wet" : ""}" data-day="${d.day}" aria-expanded="${open}" aria-controls="hours">
        <b>${shortDate(d.day)} <small>${i ? fmt(d.day, { weekday: "short" }) : t("Today")}</small></b>
        <span class="what">${icon(art)}<span>${words}</span></span>
        <span class="chance n-${mainType({ ...d, phase: d.wet })?.kind ?? "none"}">${d.chance == null ? "" : `<span class="sr">${t("chance of rain or snow")} </span>${d.chance}%`}</span>
        ${much}
        ${range(d, i ? null : band.now.temp)}
        <span class="faint winds">${d.wind == null ? "" : `<span title="${t("Strongest wind")}">${icon("wind")}<span class="sr">${t("Strongest wind")} </span>${windCell(d.wind)}</span><i>${unit("wind")}</i>`}</span>
        ${icon("chevron", "chev")}
      </button></div>`;
  });
  rows.splice(at + 1 || rows.length, 0, `<div class="hours${state.shut.has("hours") ? " shut" : ""}" id="hours" tabindex="0" role="region" aria-label="${t("Hours of the open day and the days around it")}" ${at < 0 ? "hidden" : ""}>${at < 0 ? "" : hoursTable("hours")}</div>`);
  return `<div class="head"><h2>${t("{n}-day forecast", { n: days.length })}</h2>${info(t("About the forecast"), forecastNote())}</div>
    ${state.spread || state.waiting ? "" : `<p class="norange">${t("The likely minimum and maximum didn’t load. Hours show one temperature.")} <button data-retry aria-label="${t("Load the minimum and maximum again")}">${t("Retry")}</button></p>`}
    <div class="days">${rows.join("")}</div>`;
}

const altitudes = () => `<div class="bar"><div class="segment" role="group" aria-label="${t("Altitude")}">${resort.bands.map((b, n) =>
  `<button data-band="${n}" aria-pressed="${n === state.band}">${metres(b.m)}<small>${b.name}</small></button>`).join("")}</div></div>`;

/* ---- Cameras and satellite ---- */
let cams;
/** Loads the satellite pictures once the forecast and the 3D view are done, so that they are there when the Cams tab is opened. */
async function camsAhead() {
  if (navigator.connection?.saveData) return; // then only when they are asked for
  await Promise.all([forecastShown, modelDone]);
  try {
    const { camsTab } = await import("./cams-f81838ee62.js");
    cams ??= camsTab(resort, zoned);
    cams.ahead();
  } catch (error) { console.warn(error); } // opening the tab tries again
}
async function showCams() {
  if (cams) return cams.show($("app"));
  $("app").innerHTML = `<p class="notice">${t("Loading the cameras…")}</p>`;
  try {
    const { camsTab } = await import("./cams-f81838ee62.js");
    cams ??= camsTab(resort, zoned);
  } catch { $("app").innerHTML = `<p class="notice bad">${t("The cameras didn’t load. Reload the page to try again.")}</p>`; return; }
  if (state.tab === "cams" && !state.searching) cams.show($("app"));
}

/* ---- Drawing ---- */
/** Remembers how far the tables are scrolled. A hidden table has lost its place, so it doesn't count. */
function keepScrolls() {
  if ($("hours") && !state.searching) state.scroll = $("hours").hidden ? null : $("hours").scrollLeft;
}
function draw() {
  showBack();
  if (state.tab === "cams" && !state.searching) { hideTip(); showCams(); return; }
  if (state.searching) return; // closing the search page draws again
  if (!state.view) { // coming from the cameras before the forecast is there
    if ($("app").querySelector(".cams")) $("app").innerHTML = state.failed ?? `<p class="notice">${t("Loading the forecast…")}</p>`;
    return;
  }
  const noted = tipFor?.closest("#refresh"); // its note stays while the page loads again
  hideTip();
  const band = state.view.bands[state.band];
  keepScrolls();
  const focus = document.activeElement?.closest?.("[data-band], [data-day]");
  const inBar = focus?.closest(".segment") ? ".segment " : focus?.dataset.band ? ".bands " : "";
  const find = focus && (focus.dataset.day ? `[data-day="${focus.dataset.day}"]` : `${inBar}[data-band="${focus.dataset.band}"]`);
  $("app").innerHTML = `${state.stale ? `<p class="notice bad">${t("No connection to the weather service. This is the last saved forecast.")}</p>` : ""}
    ${state.tab === "now" ? `<div class="nowtop"><div id="mountain"></div><div class="side${lifts.open ? " lifting" : ""}">${groundPart(band)}</div></div>${nowPart(state.band)}`
      : `<section class="forecast" aria-label="${t("Forecast")}">${altitudes()}${daysPart(band)}</section>`}`;
  if (state.tab === "now") {
    $("mountain").replaceWith(mountain);
    document.querySelector(".side").append(liftBox);
    document.querySelector(".ground").inert = lifts.open;
    syncLifts();
    fillMountain();
    if (!state.asked) { state.asked = true; startModel(); }
  }
  const table = $("hours");
  if (table) wheelSideways(table, () => !calm.matches);
  if (table && !table.hidden) {
    fitTail(table);
    if (state.scroll == null) goTo(table, openIndex()); else table.scrollLeft = state.scroll;
  }
  if (find) document.querySelector(find)?.focus({ preventScroll: true });
  $("place").innerHTML = `${placeWords(resort.place)}<span class="reach">${t(", ")}${t("{from} to {to}", { from: metres(resort.bands[0].m), to: metres(resort.bands.at(-1).m) })}</span>`;
  const updated = clock(localTime(undefined, new Date(state.at))); 
  $("refresh").querySelector("span").innerHTML = `<i>${t("Updated")}</i>${zoned(state.at, updated, true)}`;
  $("refresh").setAttribute("aria-label", t("Updated {time}, refresh", { time: updated }));
  const again = noted && $("refresh").querySelector("[data-moment]");
  if (again) showTip(again, true);
}
/* The names of the rows start open. They fold to their icons when the person scrolls the table sideways, and the arrow in the corner opens and closes them. The columns stay where they are, so nothing moves under the finger: the names only uncover what was behind them. */
let hand = null; // the table that the person touched last, because the page scrolls the tables too
function showNames(el, on) {
  if (on === !state.shut.has(el.id)) return;
  if (on) state.shut.delete(el.id); else state.shut.add(el.id);
  el.classList.toggle("shut", !on);
  el.querySelector("[data-names]").setAttribute("aria-expanded", on);
}
for (const type of ["pointerdown", "touchstart", "wheel", "keydown"]) document.addEventListener(type, (e) => { hand = e.target.closest?.(".hours") ?? null; }, { capture: true, passive: true });
document.addEventListener("scroll", (e) => {
  const el = e.target;
  if (!el.isConnected) return;
  if (el === hand) showNames(el, el.scrollLeft <= 4); // back at the start there is nothing behind them
  followDay(el);
}, { capture: true, passive: true });
/** The arrow. At the start of the table the first columns come along, so that no gap stays beside the icons. */
function toggleNames(el) {
  const on = state.shut.has(el.id), th = el.querySelector("tbody th"), gap = parseFloat(getComputedStyle(th).getPropertyValue("--cut"));
  hand = null; // the page scrolls here, not the person
  showNames(el, on);
  if (el.scrollLeft <= gap) el.scrollTo({ left: on ? 0 : gap, behavior: calm.matches ? "auto" : "smooth" });
}
/* The tabs. The highlight can be swiped from one to the next, and the widths follow the finger. For each tab: the widths of Now, Lifts, Forecast and Cams in parts of 100. The chosen one is the widest and its neighbors come next. */
const TABS = ["now", "forecast", "cams"], COLUMN = [0, 2, 3]; // which width belongs to which tab
// On the Now tab the highlight also covers the lifts, which belong to it.
const onAt = (i) => WIDTHS[i][COLUMN[i]] + (i ? 0 : WIDTHS[0][1]);
const WIDTHS = [[39, 25, 22, 14], [27, 0, 46, 27], [18, 0, 31, 51]];
const startOfTab = (w, i) => w.slice(0, COLUMN[i]).reduce((a, b) => a + b, 0);
/** Puts the highlight at a place from 0 (Now) to 2 (Cams), also between two tabs. */
function placeTabs(p) {
  const a = Math.min(TABS.length - 2, Math.floor(p)), f = p - a, mix = (x, y) => +(x + (y - x) * f).toFixed(2);
  const { style } = $("tabs");
  style.gridTemplateColumns = WIDTHS[a].map((w, i) => `${mix(w, WIDTHS[a + 1][i])}fr`).join(" ");
  style.setProperty("--at", mix(startOfTab(WIDTHS[a], a), startOfTab(WIDTHS[a + 1], a + 1)));
  style.setProperty("--on", mix(onAt(a), onAt(a + 1)));
  style.setProperty("--first", mix(WIDTHS[a][0], WIDTHS[a + 1][0]));
  leadTab(TABS[Math.round(p)]);
}
/** The tab under the highlight shows its long name. */
function leadTab(name) {
  $("tabs").dataset.on = name;
  for (const tab of document.querySelectorAll("[role=tab]")) tab.classList.toggle("lead", tab.dataset.tab === name);
}
/** Shows one of the tabs. */
function showTab(name) {
  keepScrolls();
  state.tab = name;
  placeTabs(TABS.indexOf(name));
  for (const tab of document.querySelectorAll("[role=tab]")) {
    const on = tab.dataset.tab === name;
    tab.setAttribute("aria-selected", on);
    tab.tabIndex = on ? 0 : -1;
    if (on) $("app").setAttribute("aria-labelledby", tab.id);
  }
  draw();
}
const phone = matchMedia("(max-width: 520px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---- Sliding through the days ----
   One table holds all days and stands under the row of the open one. When it is slid past the end of a day, the rows pass behind it to the
   other side, one after the other. While it slides they are only shifted, and nothing on the page is moved or scrolled, because iPhones end
   the table's momentum when that happens. Once it rests, the rows get their new places for good, which looks the same (`settleRows`). */
const openIndex = () => state.view.bands[state.band].days.findIndex((d) => d.day === state.open);
const headOf = (el) => el.querySelector("thead tr:last-child th").offsetWidth;
/** Where each day starts, as how far the table is scrolled when the day is at the left edge. */
const startsOf = (el) => [...el.querySelectorAll("[data-starts]")].map((th) => th.offsetLeft - headOf(el));
/** Leaves so much room after the last day that it can also come to the left edge. */
function fitTail(el) {
  el.style.setProperty("--tail", "0px");
  const table = el.firstElementChild, room = el.clientWidth - headOf(el), last = table.offsetWidth - headOf(el) - startsOf(el).at(-1);
  el.style.setProperty("--tail", `${Math.max(0, Math.floor(room - last))}px`);
}
/** Shows a day from its first interesting hour: a few hours before now, or the first full one after sunrise. Longer steps show from the start. */
function goTo(el, n) {
  const { sun, now, bands } = state.view, { day } = bands[state.band].days[n], cells = [...el.querySelectorAll("[data-time]")];
  const rise = Object.values(sun).map((s) => s.rise && hereAt(momentOf(s.rise))).find((t) => t?.startsWith(day));
  const hour = !n ? +now.slice(11, 13) - LOOK_BACK : stepOf(n) > 1 || !rise ? 0 : Math.ceil(minutes(rise) / 60);
  const at = cells.find((c) => c.dataset.time >= `${day}T${String(Math.max(0, hour)).padStart(2, "0")}:00`), first = !n && hour < 0 ? cells[0] : at;
  if (first) el.scrollLeft = first.offsetLeft - headOf(el);
}
/** Everything on the page that can move while the table stays. */
const movers = () => [...document.querySelectorAll(".top, #tabs, .forecast > :not(.days), .dayrow, footer")];
const slack = { "--high": 0, "--low": 0 }; // room added over and under the page, where it can't scroll far enough to hold the table
function setSlack(name, px) { slack[name] = px; document.documentElement.style.setProperty(name, `${px}px`); }
/** Scrolls the page until `el` is at `y` on the screen again. */
function hold(el, y, stretch) {
  const off = () => el.getBoundingClientRect().top - y, go = () => pane().scrollBy({ top: off(), behavior: "instant" });
  go();
  if (!stretch || Math.abs(off()) < 1) return;
  if (off() > 0) { setSlack("--low", Math.ceil(off())); go(); } else setSlack("--high", -off());
}
/** Runs `change`, and lets everything glide from where it was to where it is then. */
function glide(list, change, time = 750) {
  const from = new Map(list.map((el) => [el, el.getBoundingClientRect().top]));
  for (const el of list) for (const a of el.getAnimations()) if (a.id === "glide") a.cancel();
  change();
  if (calm.matches) return;
  for (const el of list) {
    const box = el.getBoundingClientRect();
    const by = from.get(el) - box.top;
    if (Math.abs(by) < 1 || (box.top > innerHeight && from.get(el) > innerHeight)) continue;
    el.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: time, easing: "cubic-bezier(.45, .05, .2, 1)", id: "glide" });
  }
}
/** Puts the rows on the right side of the table and marks the open one. */
function sortRows(table, n) {
  const rows = [...document.querySelectorAll(".dayrow")], focus = document.activeElement;
  rows.forEach((row, i) => { if (i <= n && row.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_PRECEDING) table.before(row); });
  rows.toReversed().forEach((row, i) => { if (rows.length - 1 - i > n && row.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING) table.after(row); });
  rows.forEach((row, i) => row.querySelector(".day").setAttribute("aria-expanded", i === n));
  if (focus?.closest?.(".dayrow") && document.activeElement !== focus) focus.focus({ preventScroll: true });
}
/** The day at the left edge of the table. */
function dayAtEdge(el) {
  const starts = startsOf(el), was = openIndex();
  const n = Math.max(0, starts.findLastIndex((x) => x <= el.scrollLeft + 12));
  return n < was && el.scrollLeft > starts[was] - 30 ? was : n; // no flicker right at the border
}
/** Opens the day that has come to the left edge of the table, while the table stays where it is. */
function followDay(el) {
  if (el.id !== "hours" || el.hidden) return;
  settleSoon();
  const n = dayAtEdge(el);
  if (n !== openIndex()) {
    if (crossing?.el !== el) crossing = startCrossing(el);
    state.open = state.view.bands[state.band].days[n].day;
    crossing.to = n;
    crossing.rows.forEach((row, i) => row.querySelector(".day").setAttribute("aria-expanded", i === n));
    if (!crossing.frame) { crossing.time = performance.now(); crossing.frame = requestAnimationFrame(cross); }
  }
  if (crossing) restSoon();
}
/* `at` is how far the rows are, as the number of the open day: 2.5 when the third row is half way to the other side. */
let crossing = null, resting;
function startCrossing(el) {
  for (const a of document.getAnimations()) if (a.id === "glide") a.finish();
  const rows = [...document.querySelectorAll(".dayrow")], tops = rows.map((row) => row.getBoundingClientRect().top), box = el.getBoundingClientRect();
  const base = rows.filter((row) => row.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).length - 1;
  const heights = rows.map((row, i) => (i === base ? box.top : tops[i + 1] ?? row.getBoundingClientRect().bottom) - tops[i]);
  const others = movers().map((node) => {
    const top = node.getBoundingClientRect().top, held = getComputedStyle(node).position === "sticky", first = Boolean(node.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!held) return { node, first, row: rows.indexOf(node) };
    node.style.position = "relative";
    const free = node.getBoundingClientRect().top; // where it would be if it didn't stick
    node.style.position = "";
    return { node, first, row: -1, top, free, sticks: parseFloat(getComputedStyle(node).top) || 0 };
  });
  return { el, rows, base, heights, others, tall: (tops[base + 1] ?? box.bottom) - box.top, y: box.top, at: base, to: base, speed: 0, time: 0, frame: 0 };
}
const PACE = 0.27; // seconds: a single row takes about four times this. The rows are the faster, the more of them are behind the table
function cross(time) {
  const c = crossing;
  if (!c) return;
  c.frame = 0;
  if (!c.el.isConnected || c.el.hidden) { crossing = null; return; }
  const passed = Math.min(0.05, Math.max(0.001, (time - c.time) / 1000)), far = c.at - c.to;
  c.time = time;
  if (calm.matches) c.at = c.to;
  else { // a spring that never swings over
    const k = 2 / PACE, x = k * passed, fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3), push = (c.speed + k * far) * passed;
    c.speed = (c.speed - k * push) * fade;
    c.at = c.to + (far + push) * fade;
    if (Math.abs(c.at - c.to) < 0.004 && Math.abs(c.speed) < 0.05) { c.at = c.to; c.speed = 0; }
  }
  // A row first goes behind the table, with those on its side closing up, and then comes out on the other side, where the others make room. So there is never a gap.
  const up = c.at > c.base, part = (i) => Math.min(1, Math.max(0, up ? c.at - i + 1 : i - c.at)); // how far row i is on its way, from 0 to 1
  const total = (share) => c.heights.reduce((sum, height, i) => sum + (up ? i > c.base : i <= c.base) * height * share(part(i)), 0) * (up ? -1 : 1);
  const leaves = total((p) => Math.min(1, 2 * p)), comes = total((p) => Math.max(0, 2 * p - 1)), over = up ? comes : leaves, under = up ? leaves : comes; // the shift over and under the table
  for (const { node, row, first, top, free, sticks } of c.others) {
    let by = first ? over : under;
    if (row >= 0 && first !== up && part(row) >= 0.5) by = up ? over - c.tall : under + c.tall;
    if (top != null) by = Math.max(sticks, free + by) - top;
    node.style.translate = by ? `0 ${by.toFixed(2)}px` : "";
  }
  if (c.at !== c.to) c.frame = requestAnimationFrame(cross);
}
function restSoon() {
  clearTimeout(resting);
  resting = setTimeout(() => { if (touching || crossing?.frame) restSoon(); else settleRows(); }, 150);
}
/** Gives the shifted rows their places on the page. */
function settleRows() {
  const c = crossing;
  if (!c) return;
  crossing = null;
  cancelAnimationFrame(c.frame);
  clearTimeout(resting);
  for (const { node } of c.others) node.style.translate = "";
  if (!c.el.isConnected || c.el.hidden) return;
  const is = c.el.getBoundingClientRect().top, y = Math.abs(is - tableTop) < 1 ? tableTop : is;
  tableTop = y; // scrolling rounds to whole pixels, which would add up over many days
  setSlack("--high", 0); setSlack("--low", 0);
  sortRows(c.el, openIndex());
  hold(c.el, y, true);
}
document.addEventListener("scroll", (e) => { if (crossing && e.target !== crossing.el) restSoon(); }, { capture: true, passive: true }); // the page is being scrolled
let tableTop = NaN, settling, touching = false;
/** Takes the added room away once the hand is off the table. */
function settleSoon() {
  clearTimeout(settling);
  settling = setTimeout(() => {
    if (touching || crossing) return settleSoon();
    if (slack["--high"] || slack["--low"]) glide([...movers(), ...($("hours") ? [$("hours")] : [])], () => { setSlack("--high", 0); setSlack("--low", 0); });
  }, 700);
}
document.addEventListener("touchstart", () => { touching = true; }, { capture: true, passive: true });
for (const type of ["touchend", "touchcancel"]) document.addEventListener(type, (e) => { touching = e.touches.length > 0; }, { capture: true, passive: true });
/** Scrolls the page so that `el` is around the middle of the room under the altitude bar, with `least` px free above it. */
function center(el, least = 0) {
  const top = document.querySelector(".forecast .bar").offsetHeight, box = el.getBoundingClientRect(), room = innerHeight - top;
  pane().scrollBy({ top: box.top - top - Math.max(least, (room - box.height) / 2), behavior: "instant" });
}
/** A tap on a day opens it, or closes it when it is open. The table comes to the middle of the screen, with days above and below it, and a closed day too. */
function toggleDay(day) {
  settleRows();
  const table = $("hours"), row = document.querySelector(`[data-day="${day}"]`).closest(".dayrow");
  hand = null;
  glide(movers(), () => {
    state.open = state.open === day ? null : day;
    setSlack("--high", 0); setSlack("--low", 0);
    const n = openIndex();
    table.hidden = n < 0;
    sortRows(table, n < 0 ? 99 : n);
    if (n < 0) return center(row);
    if (!table.firstElementChild) table.innerHTML = hoursTable("hours");
    showNames(table, true);
    fitTail(table);
    goTo(table, n);
    center(table, row.offsetHeight);
  }, 550);
  if (!table.hidden && !calm.matches) table.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 550 });
}
addEventListener("resize", () => { settleRows(); const el = $("hours"); if (el && !el.hidden) { fitTail(el); goTo(el, openIndex()); } });
function drawTheme() {
  const light = document.documentElement.dataset.theme === "light";
  $("theme").innerHTML = icon(light ? "moon" : "sun");
  $("theme").setAttribute("aria-label", light ? t("Use the dark theme") : t("Use the light theme"));
  document.querySelector('meta[name="theme-color"]').content = light ? "#e9edf3" : "#36393f";
}

/* ---- The note itself ---- */
const tip = $("tip");
let tipFor = null, pinned = false, shut = null; // what the note is about, whether a tap opened it, and what the mouse is still on after a click closed its note
function showTip(el, pin = false) {
  hideTip();
  tipFor = el;
  pinned = pin;
  shut = null;
  el.classList.add("telling"); // its dotted line shows as long as the note
  const { moon } = el.dataset;
  tip.classList.toggle("moontip", moon != null);
  if (moon == null) tip.textContent = el.dataset.moment ? zoneTip(+el.dataset.moment) : el.dataset.tip;
  else {
    tip.innerHTML = `<canvas></canvas>${el.dataset.tip}`;
    const canvas = tip.firstChild;
    import("./bigmoon-040c5d8f29.js").then(({ drawMoon }) => drawMoon(canvas, +moon)).catch(() => { canvas.remove(); if (tipFor === el) placeTip(); }); // the name alone will do
  }
  tip.hidden = false;
  if (el.matches("button, [role=button]")) el.setAttribute("aria-describedby", "tip");
  placeTip();
}
/** Puts the note over what it is about, or under it when there is no room. */
function placeTip() {
  const a = tipFor.getBoundingClientRect(), b = tip.getBoundingClientRect(), gap = 8;
  tip.style.left = `${Math.max(gap, Math.min(innerWidth - b.width - gap, a.left + a.width / 2 - b.width / 2))}px`;
  tip.style.top = `${Math.max(gap, Math.min(a.top - b.height - gap > 0 ? a.top - b.height - gap : a.bottom + gap, innerHeight - b.height - gap))}px`;
}
function hideTip() {
  tipFor?.removeAttribute("aria-describedby");
  tipFor?.classList.remove("telling");
  tipFor = null;
  pinned = false;
  tip.hidden = true;
}
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse") return;
  if (pinned) return;
  const el = e.target.closest("[data-tip]");
  if (el !== shut) shut = null;
  if (el) { if (el !== tipFor && el !== shut) showTip(el); } else if (tipFor && e.target.closest("[data-moment]") !== tipFor) hideTip();
});
document.addEventListener("focusin", (e) => { if (e.target.matches("html:not(.byhand) [data-tip]:focus-visible")) showTip(e.target); });
document.addEventListener("focusout", hideTip);
/* A press anywhere else closes the note, and the longer ones behind the info buttons too. Not on the click, because iPhones send none from plain places on the page. */
document.addEventListener("pointerdown", (e) => {
  if (tipFor && !tipFor.contains(e.target)) hideTip();
  for (const open of document.querySelectorAll("details.info[open]")) if (!open.contains(e.target)) open.open = false;
}, { capture: true });
/** The longer notes hang on their button. This moves one that would reach over an edge of the screen, and lets it scroll where it is too long. */
function fitNote(note) {
  const GAP = 8, LEAST = 220; // LEAST is the height worth staying under the button for
  Object.assign(note.style, { translate: "", maxHeight: "", overflowY: "" });
  if (getComputedStyle(note).position !== "absolute") return; // part of the menu on phones
  const { clientWidth: wide, clientHeight: tall } = document.documentElement, a = note.getBoundingClientRect(), up = note.parentElement.classList.contains("up");
  const x = Math.max(GAP - a.left, Math.min(0, wide - GAP - a.right)), room = up ? a.bottom - GAP : tall - GAP - a.top;
  let y = 0;
  if (a.height > room) {
    const high = Math.min(a.height, Math.max(room, LEAST), tall - 2 * GAP);
    Object.assign(note.style, { maxHeight: `${high}px`, overflowY: "auto" });
    y = high > room ? (up ? 1 : -1) * (high - room) : 0;
  }
  if (x || y) note.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
}
document.addEventListener("toggle", (e) => { if (e.target.matches?.("details.info[open]")) fitNote(e.target.querySelector(".note")); }, { capture: true });
/** A tap on what has a note opens it, and closes it again. After a hover the first click keeps it open. */
function tapTip(el) {
  if (tipFor === el && (pinned || !el.matches(":hover"))) { hideTip(); shut = el; } else showTip(el, true);
}
// A tap on a time shows the resort's. Only the refresh button also does its own work then.
const onTime = (e) => {
  const el = e.target.closest?.("[data-moment]");
  if (!el) return;
  if (!el.closest("#refresh")) { e.stopPropagation(); e.preventDefault(); }
  tapTip(el);
};
document.addEventListener("click", onTime, { capture: true });
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[data-moment]")) onTime(e); }, { capture: true });
document.addEventListener("click", (e) => { if (e.target.closest("[data-moment]")) return; const el = e.target.closest("[data-tip]"); if (el?.closest("#hours")) return; if (el) tapTip(el); else hideTip(); }); // the notes in the table are only for a mouse that rests on them
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches?.("[role=button][data-tip]")) { e.preventDefault(); tapTip(e.target); } });
document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; hideTip(); for (const open of document.querySelectorAll("details.info[open]")) open.open = false; });
document.addEventListener("scroll", hideTip, { capture: true, passive: true });

/* ---- Loading ---- */
let loading = false;
const EVERY = 10 * 60e3; // ms between looks for new weather
async function load(force = false) {
  if (loading) return;
  loading = true;
  loadedAt = Date.now();
  state.waiting = true;
  $("refresh").classList.add("busy");
  // The season and the station may fail on their own; the forecast still shows.
  const quiet = (promise) => promise.catch((error) => { console.warn(error); return null; });
  const season = quiet(loadSeason(resort)), station = quiet(loadRecorded(resort)), spread = quiet(loadSpread(resort));
  quiet(loadSnow(resort)).then((found) => { if (found) { state.snow = found; if (state.view) draw(); } }); // only a line in a note waits for it, so nothing else does
  try {
    const forecast = await loadForecast(resort, { force });
    const show = (past) => {
      state.at = forecast.at;
      state.stale = forecast.stale;
      state.view = build(resort, forecast.bands, past, localTime(resort.timezone), forecast.fog, state.spread, { ms: momentOf, here: hereAt }, state.station, forecast.air);
      draw();
    };
    if (!state.view) show(null);
    shownForecast();
    const [past, m, apart] = await Promise.all([season, station, spread]);
    state.spread = apart ?? state.spread;
    state.station = m ?? state.station;
    state.waiting = false;
    show(past);
  } catch (error) {
    console.error(error);
    state.failed = `<p class="notice bad">${error.status === 429 ? t("Too many requests from your network. Try again later.") : t("The forecast didn’t load. Check your connection.")} <button id="again">${t("Try again")}</button></p>`;
    if (!state.view && state.tab !== "cams") $("app").innerHTML = state.failed;
  } finally {
    shownForecast();
    loading = false;
    $("refresh").classList.remove("busy");
  }
}

const { content: version } = document.querySelector("meta[name=version]");
if (!version) wordPage((words) => t(words)); // a released page has them written in
if (!$("look")) showLook({ name: resort.name, ...resort.pictures }); // see the head of page.html
$("resort").innerHTML = `${resort.name}${icon("chevron")}`;
$("resort").setAttribute("aria-label", t("{resort}, choose another resort", { resort: resort.name }));
$("refresh").innerHTML = `<span></span>${icon("refresh")}`;
drawTheme();
const tellAbout = () => { $("about").innerHTML = about(resort); };
tellAbout();
$("settings").innerHTML = icon("gear");
/* Full screen, on Android phones only: iPhones don't allow it, and opened from the Home Screen there are no bars to hide. */
if (/Android.*Mobile/.test(navigator.userAgent) && document.fullscreenEnabled && !matchMedia("(display-mode: standalone)").matches) {
  const full = Object.assign(document.createElement("button"), { className: "iconbtn", id: "full" });
  const paint = () => {
    full.innerHTML = icon(document.fullscreenElement ? "shrink" : "expand");
    full.setAttribute("aria-label", document.fullscreenElement ? t("Leave full screen") : t("Full screen"));
  };
  full.addEventListener("click", () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})); // the browser said no
  document.addEventListener("fullscreenchange", paint);
  paint();
  $("settings").before(full);
}

/* ---- Settings: a menu, and a page of its own behind each entry. The windows and the change log look like those of the games. ---- */
const sheet = Object.assign(document.createElement("dialog"), { tabIndex: -1 });
sheet.setAttribute("aria-labelledby", "sheet");
document.body.append(sheet);
const unitList = () => Object.entries(CHOICES).map(([key, { name, options }]) => `<div class="unit" role="group" aria-label="${name}"><span>${name}</span>
  <div class="segment">${Object.entries(options).map(([value, words]) => `<button data-unit="${key}" data-value="${value}" aria-pressed="${units[key] === value}">${words}</button>`).join("")}</div></div>`).join("");
function changeList() {
  let shown;
  return `<ol class="changes" tabindex="0" aria-label="${t("Change log")}">${CHANGES.map((c) => {
    const same = shown === (shown = c.date); // a day is named once, on its first entry
    return `<li lang="en"><div class="on">${same ? "" : `<time datetime="${c.date}">${lang === "en" ? `${shortDate(c.date)}, ${c.date.slice(0, 4)}` : c.date.replaceAll("-", "/")}</time>`}<small>v${c.version}</small></div><span>${c.text}</span></li>`;
  }).join("")}</ol>`;
}
const SHEETS = {
  menu: [t("Settings"), () => `<div class="options">
      <button class="btn option" data-sheet="language">${icon("globe")}<span>${t("Language")}<small>${LANGUAGES[lang]}</small></span>${icon("chevron", "more")}</button>
      <button class="btn option" data-sheet="units">${icon("sliders")}<span>${t("Units")}</span>${icon("chevron", "more")}</button>
    </div><p class="build">${t("Version {version}", { version })}<button class="iconbtn" data-sheet="changes" aria-label="${t("Change log")}">${icon("history")}</button></p>`],
  language: [t("Language"), () => `<div class="options" role="group" aria-label="${t("Language")}">${Object.entries(LANGUAGES).map(([key, name]) => `<button class="btn option" data-language="${key}" lang="${CODES[key]}" aria-pressed="${key === lang}"><span>${name}</span><i></i></button>`).join("")}</div>`],
  units: [t("Units"), () => `<div id="units">${unitList()}</div>`],
  changes: [t("Change log"), changeList],
};
function openSheet(name, from) {
  const [title, inside] = SHEETS[name];
  sheet.dataset.name = name;
  sheet.innerHTML = `<div><h2 id="sheet">${name === "menu" ? "" : `<button class="iconbtn back" data-sheet="menu" aria-label="${t("Back to settings")}">${icon("chevron")}</button>`}${title}</h2>${inside()}<div class="row"><button class="btn primary" data-close>${t("Close")}</button></div></div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  (from ? sheet.querySelector(`[data-sheet="${from}"]`) : sheet).focus({ preventScroll: true });
}
$("settings").addEventListener("click", () => openSheet("menu"));
sheet.addEventListener("click", (event) => {
  if (event.target === sheet || event.target.closest("[data-close]")) return sheet.close();
  const to = event.target.closest("[data-sheet]"), choice = event.target.closest("[data-unit]"), language = event.target.closest("[data-language]")?.dataset.language;
  if (to) return openSheet(to.dataset.sheet, to.dataset.sheet === "menu" && sheet.dataset.name);
  if (language) return language === lang ? sheet.close() : setLanguage(language);
  if (!choice) return;
  const { unit: key, value } = choice.dataset;
  setUnit(key, value);
  tellAbout();
  $("units").innerHTML = unitList();
  $("units").querySelector(`[data-unit="${key}"][data-value="${value}"]`).focus();
  if (state.view) draw();
});

/* ---- The page of resorts ---- */
let place = 0; // how far the weather was scrolled
let other = false; // another resort was picked. The page starts anew with it, because everything here is made for one
const search = startSearch($("search"), (id) => {
  if (!id && !last) return; // the first visit has no resort to go back to
  if (id) save("last", last = id);
  other = Boolean(id) && id !== resort.id;
  if (history.state?.resorts && !history.state.first) { history.back(); return; }
  try { history[history.state?.first ? "pushState" : "replaceState"](null, "", addressOf(id ?? resort.id)); } catch { /* not allowed in some previews */ }
  if (other) location.reload(); else showSearch(false);
});
function showSearch(on) {
  if (on === state.searching) return;
  if (on) { keepScrolls(); place = pane().scrollTop; hideTip(); }
  state.searching = on;
  document.documentElement.classList.remove("first");
  $("search").hidden = !on;
  $("page").hidden = on;
  if (on) { pane().scrollTop = 0; search.open(Boolean(last)); return; }
  $("hours")?.remove(); // its place is already kept
  draw();
  pane().scrollTop = place;
  $("resort").focus({ preventScroll: true });
  if (Date.now() - loadedAt > EVERY) load(); // nothing loads while the page of resorts is open
}
$("resort").addEventListener("click", () => {
  try { history.pushState({ resorts: true }, "", "#resorts"); } catch { /* not allowed in some previews */ }
  showSearch(true);
});
/** Puts the address of a resort in the place of the one that shows. */
const setAddress = (id) => { try { history.replaceState(null, "", addressOf(id)); } catch { /* not allowed in some previews */ } };
addEventListener("popstate", () => {
  if (!other) return showSearch(Boolean(history.state?.resorts));
  setAddress(last); // one comes back to the address of the resort before
  location.reload();
});
// Someone put another address in while the page was open. The browser doesn't load the page for that.
addEventListener("hashchange", () => {
  if (other || history.state?.resorts) return;
  if ((addressed() ?? resort.id) !== resort.id) location.reload(); else setAddress(resort.id);
});
setAddress(resort.id); // from here on it can be shared. Loading on the page of resorts is up to js/start.js
document.documentElement.classList.remove("first");

$("refresh").addEventListener("click", () => load(true));
$("theme").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  save("theme", theme);
  drawTheme();
  model?.theme(theme);
});
$("lifts").innerHTML = `${icon("lift")}<span>${t("Lifts")}</span>${icon("close", "x")}`;
$("tab-now").querySelector(".brief").innerHTML = `${icon("peak")}${t("Now")}`;
$("lifts").addEventListener("click", () => { if (state.view && !swipe.done) showLifts(!lifts.open); });
$("tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (tab && !swipe.done) chooseTab(tab.dataset.tab);
});
function chooseTab(name) {
  if (name === state.tab) return placeTabs(TABS.indexOf(name));
  showTab(name);
}
const swipe = { id: null, moved: false, done: false }; // `done` tells the click that follows a swipe apart from a real one
$("tabs").addEventListener("pointerdown", (e) => {
  if (e.button || swipe.id != null) return;
  Object.assign(swipe, { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, at: e.timeStamp, speed: 0, moved: false, done: false, from: TABS.indexOf(state.tab) });
});
addEventListener("pointermove", (e) => {
  if (e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x;
  if (!swipe.moved) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - swipe.y)) return;
    swipe.moved = true;
    $("tabs").setPointerCapture(e.pointerId);
    $("tabs").classList.add("swiping");
  }
  const time = e.timeStamp - swipe.at;
  if (time > 0) swipe.speed = 0.6 * ((e.clientX - swipe.last) / time) + 0.4 * swipe.speed; // px per ms
  swipe.last = e.clientX;
  swipe.at = e.timeStamp;
  // The middle of the highlight follows the finger.
  const middle = WIDTHS.map((w, i) => startOfTab(w, i) + w[COLUMN[i]] / 2), x = middle[swipe.from] + (dx / $("tabs").clientWidth) * 100;
  const a = x < middle[1] ? 0 : 1;
  swipe.place = Math.max(0, Math.min(2, a + (x - middle[a]) / (middle[a + 1] - middle[a])));
  placeTabs(swipe.place);
});
for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => {
  if (e.pointerId !== swipe.id) return;
  swipe.id = null;
  if (!swipe.moved) return;
  swipe.done = true;
  setTimeout(() => { swipe.done = false; });
  $("tabs").classList.remove("swiping");
  const quick = Math.abs(swipe.speed) > 0.35 && e.timeStamp - swipe.at < 80, { from, place } = swipe;
  let to = type === "pointercancel" ? from : Math.round(place);
  if (quick && to === from) to = Math.max(0, Math.min(TABS.length - 1, from + Math.sign(swipe.speed))); // a short flick is enough for the next tab
  chooseTab(TABS[to]);
});
$("tabs").addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const all = [...document.querySelectorAll("[role=tab]")], next = all[(all.findIndex((t) => t.dataset.tab === state.tab) + (event.key === "ArrowLeft" ? 2 : 1)) % all.length];
  next.click();
  next.focus();
});
// An open note closes with a click elsewhere or Escape.
const closeNotes = (keep) => document.querySelectorAll(".info[open]").forEach((el) => { if (el !== keep) el.open = false; });
/** On a small screen one button holds everything of the 3D view, with the choices already unfolded. */
function openMenu(open) {
  mountain.querySelector(".views").classList.toggle("open", open);
  mountain.querySelector(".viewmenu").setAttribute("aria-expanded", open);
  for (const el of mountain.querySelectorAll(".views .options")) el.open = open;
}
/** On a phone only the chosen span shows, until it is tapped. */
function openSpans(open) {
  mountain.querySelector(".spans").classList.toggle("open", open);
  for (const b of mountain.querySelectorAll("[data-span]")) if (phone.matches) b.setAttribute("aria-expanded", open); else b.removeAttribute("aria-expanded");
}
const menuOpen = () => mountain.querySelector(".views").classList.contains("open");
document.addEventListener("click", (event) => {
  if (menuOpen()) { if (event.target.closest(".viewbody, .viewmenu")) return; openMenu(false); }
  closeNotes(event.target.closest(".info"));
  if (!event.target.closest(".spans")) openSpans(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (menuOpen()) { openMenu(false); mountain.querySelector(".viewmenu").focus(); }
  closeNotes();
  openSpans(false);
});
phone.addEventListener("change", () => { openMenu(false); openSpans(false); if (state.view && document.querySelector(".ground")) refreshNow(); });
openSpans(false);
$("app").addEventListener("click", (event) => {
  if (event.target.closest("#again")) return load(true);
  if (event.target.closest("[data-reload]")) return location.reload();
  if (event.target.closest("[data-retry]")) { const again = load(); draw(); return again; }
  const fold = event.target.closest("#unfold");
  if (fold) {
    const open = fold.getAttribute("aria-expanded") !== "true";
    if (!open && resort.bands[state.band].folded) { state.band -= 1; refreshNow(); model?.follow(); } // the choice moves to the altitude that stays
    return unfold(open);
  }
  if (event.target.closest(".viewmenu")) return openMenu(!menuOpen());
  if (event.target.closest(".reset")) return model?.resetLifts();
  const lift = event.target.closest("[data-lift]");
  if (lift) return pickLift(liftList().find((l) => String(l.id) === lift.dataset.lift)?.id ?? null);
  const choice = event.target.closest("[data-set]");
  if (choice) {
    const { set, value } = choice.dataset;
    visible[set] = value || !visible[set];
    save(`view:${set}`, value || (visible[set] ? "on" : "off"));
    drawSwitches();
    showParts();
    if (set === "linked") { drawLifts(); syncLifts(); }
    return;
  }
  const names = event.target.closest(".hours :is([data-names], th[scope=row])");
  if (names) return toggleNames(names.closest(".hours"));
  const wide = event.target.closest("[data-span]");
  if (wide) {
    const list = wide.parentElement, open = phone.matches && !list.classList.contains("open");
    openSpans(open);
    if (open) return; // on a phone the first tap only shows the others
    span = +wide.dataset.span;
    return showHour(Math.min(span, shownIndex() - state.view.nowIndex));
  }
  const band = event.target.closest("[data-band]"), day = event.target.closest("[data-day]");
  if (band) {
    state.band = +band.dataset.band;
    if (state.tab !== "now") return draw();
    refreshNow();
    model?.follow(); // the lines go along while the boxes grow
  } else if (day) {
    toggleDay(day.dataset.day);
  }
});
const wake = () => { if (document.visibilityState === "visible" && !state.searching) load(); };
document.addEventListener("visibilitychange", wake);
/** Coming back with the browser's back button can bring the page from memory. It then starts over like a new visit. */
addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  state.band = bandAt(resort.main);
  state.hour = null;
  span = SPAN;
  unfold(false);
  if (state.tab !== "now") showTab("now");
  if (!state.view) return;
  if (state.tab === "now" && !state.searching) { showHour(0); model?.follow(); } else draw();
});
setInterval(wake, EVERY);
showTab(state.tab);
load();
if (state.tab === "now" && !state.searching) { // the 3D view starts while the forecast is on its way
  $("app").innerHTML = `<div class="nowtop"><div id="mountain"></div><div class="side"><p class="notice">${t("Loading the forecast…")}</p></div></div>`;
  $("mountain").replaceWith(mountain);
  state.asked = true;
  startModel();
} else if (!state.searching && state.tab !== "cams") $("app").innerHTML = `<p class="notice">${t("Loading the forecast…")}</p>`;
// Once the page has what it needs, so that saving takes nothing from it.
const settled = () => setTimeout(() => keepFiles().finally(camsAhead), 3000);
if (document.readyState === "complete") settled(); else addEventListener("load", settled);
