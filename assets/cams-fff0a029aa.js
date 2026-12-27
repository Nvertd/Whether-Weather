// The Cams tab: the resort's live cameras and the newest satellite picture. Loaded when the tab is first opened, or ahead of that for the satellite pictures.
// The camera plays by itself, without sound, each time the tab is opened.
// The cameras are the resort's own YouTube streams, shown in YouTube's own player. YouTube's terms don't allow taking
// frames out of a stream or keeping them, so the last hours are played by moving the player itself through the stream.
import { t, dateWords } from "./lang-9890b4440a.js";
import { icon, notHere } from "./icons-f7104eb31e.js";
import { CLOUDY, finished, frameOf, newest, madeFor } from "./satellite-de70abf78e.js";

const BACK = 6 * 3600, STEP = 300; // seconds: how far back the replay starts, and how far it moves each time
const LONGEST = 10000; // ms to wait for a picture before moving on: most take 0.3 s, but now and then YouTube loads for some seconds
const WEB = "https://nvertd.github.io/Whether-Weather/#cams";
const online = location.protocol.startsWith("http"); // YouTube refuses pages that are opened from a file

let ready;
/** YouTube's player script. Nothing is asked from YouTube before the tab is opened. */
const youtube = () => ready ??= new Promise((done, fail) => {
  window.onYouTubeIframeAPIReady = () => done(window.YT);
  const script = Object.assign(document.createElement("script"), { src: "https://www.youtube.com/iframe_api" });
  script.onerror = () => { ready = null; script.remove(); fail(new Error(t("YouTube didn’t answer."))); };
  document.head.append(script);
});

/** "5 h 20 min ago", in steps of the replay. */
const ago = (seconds) => {
  const min = Math.round(seconds / 60), h = Math.floor(min / 60);
  return min < 1 ? t("Live") : t("{time} ago", { time: [h && t("{n} h", { n: h }), min % 60 && t("{n} min", { n: min % 60 })].filter(Boolean).join(" ") });
};

export function camsTab(resort, zoned) {
  const root = Object.assign(document.createElement("section"), { className: "cams" });
  root.setAttribute("aria-label", t("Cameras and satellite"));
  const clock = (date, more) => dateWords(date, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", ...more });
  const frame = resort.space && frameOf(resort.space), percent = (list) => list.map((v) => (v * 100).toFixed(1));
  let cam = resort.streams?.at(-1), player = null, run = 0, back = 0;

  root.innerHTML = `<article class="live">
    <div class="title"><h2>${t("Live cameras")}</h2>${resort.cams ? `<a href="${resort.cams}">${t("Resort’s camera page")}</a>` : ""}</div>
    ${cam ? `<div class="segment camlist" role="group" aria-label="${t("Camera")}">${resort.streams.map((c, i) => `<button data-cam="${i}" aria-pressed="${c === cam}">${c.name}<small>${c.m.toLocaleString("en-US")} m</small></button>`).join("")}</div>
    <div class="stage"></div>
    <div class="replay">
      <div class="camgo"><button data-go="live">${t("Live")}</button><button data-go="back">${t("Last 6 hours")}</button><output></output>${document.fullscreenEnabled ? `<button class="wide" aria-label="${t("Full screen")}">${icon("expand")}</button>` : ""}</div>
      <input type="range" min="${-BACK}" max="0" step="${STEP}" value="0" aria-label="${t("Time in the last 6 hours")}">
    </div>
` : notHere("camera")}
  </article><article class="space">
    <div class="title"><h2>${t("From space")}</h2>${frame ? `<details class="info"><summary class="iconbtn" aria-label="${t("About the satellite picture")}">${icon("info")}</summary><div class="note"><p>${t("The newest picture from the Sentinel-2 satellite. A new one comes every 2 to 5 days, often with clouds.")}</p><p>${t("<b>Cloud cover</b> is for an area 110 km wide, so the resort can be clearer or cloudier. From {n}% on, a button shows the last clearer picture.", { n: CLOUDY })}</p><p>${t("Contains modified Copernicus Sentinel data {year}.", { year: new Date().getFullYear() })}</p></div></details></div>
    <div class="taken"><p role="status"></p><button class="clearer" hidden></button></div>
    <div class="shot" style="aspect-ratio:${(frame.wide / frame.high).toFixed(4)}"><canvas role="img" aria-label="${t("Satellite picture of the resort")}"></canvas><div class="pins" hidden><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${["rim", "cut"].map((cls) => `<path class="${cls}" d="M${frame.edge.map((p) => percent(p).join(" ")).join("L")}z"/>`).join("")}</svg><svg class="compass" viewBox="0 0 44 44" role="img" aria-label="${t("North")}" style="--turn:${frame.north.toFixed(1)}deg"><g class="rose"><path d="M22 14l6 17-6-4-6 4z"/><text x="22" y="11">N</text></g></svg>${resort.bands.filter((b) => !b.folded).map((b) => {
      const [x, y] = percent(frame.at(b.at));
      return `<span${x > 70 ? ' class="west"' : ""} style="left:${x}%;top:${y}%">${b.m.toLocaleString("en-US")} m</span>`;
    }).join("")}</div><div class="empty"></div></div>` : `</div>${notHere("satellite")}`}
  </article>`;
  const $ = (find) => root.querySelector(find);
  const stage = $(".stage"), slider = $(".replay input"), out = $(".replay output");

  /* ---- Cameras ---- */
  const seconds = () => { const end = player?.getDuration?.(); return end > 60 ? end : 0; };
  function mark(mode) {
    for (const b of root.querySelectorAll("[data-go]")) b.setAttribute("aria-pressed", b.dataset.go === mode);
  }
  function tell() {
    slider.value = -back;
    slider.style.setProperty("--w", `${100 - back / BACK * 100}%`);
    const at = Date.now() - back * 1000, words = back ? `${clock(at)}${t(", ")}${ago(back)}` : t("Live");
    slider.setAttribute("aria-valuetext", words);
    if (player) out.innerHTML = back ? zoned(at, words) : words; else out.textContent = "";
  }
  function poster(words = "") {
    run++;
    try { player?.destroy(); } catch { /* its frame is gone already */ }
    player = null;
    back = 0;
    slider.disabled = true;
    const link = `https://www.youtube.com/watch?v=${cam.id}`;
    stage.innerHTML = online
      ? `<button class="empty start">${icon("play", "big")}<b>${words ? t("Try again") : t("Play {camera}", { camera: cam.name })}</b><span>${words}</span></button>`
      : `<div class="empty">${icon("camera", "big")}<b>${t("Cameras need the web page")}</b><span>${t("YouTube doesn’t play in a file opened from the computer. {page} or {video}.", { page: `<a href="${WEB}">${t("Open the web page")}</a>`, video: `<a href="${link}">${t("watch {camera} on YouTube", { camera: cam.name })}</a>` })}</span></div>`;
    for (const b of root.querySelectorAll("[data-go]")) b.disabled = !online;
    if ($(".wide")) $(".wide").disabled = true;
    mark("");
    tell();
  }
  /** Moves the player and waits until it shows the new place. */
  function jump(to) {
    return new Promise((done) => {
      const timer = setTimeout(done, LONGEST);
      player.moved = () => { clearTimeout(timer); done(); };
      player.seekTo(to, true);
      player.playVideo();
    });
  }
  async function start() {
    if (player) return true;
    const mine = ++run;
    stage.innerHTML = `<div class="empty"><b>${t("Starting the camera…")}</b></div>`;
    try {
      const YT = await youtube();
      if (mine !== run) return false;
      stage.innerHTML = "<div></div>";
      return await new Promise((done) => {
        const late = setTimeout(() => { if (mine === run) poster(t("The camera didn’t start.")); done(false); }, 20e3);
        const ended = (words) => { clearTimeout(late); if (mine === run || player === made) poster(words); done(false); };
        const made = player = new YT.Player(stage.firstChild, {
          host: "https://www.youtube-nocookie.com", videoId: cam.id, width: "100%", height: "100%",
          playerVars: { autoplay: 1, mute: 1, playsinline: 1, rel: 0, controls: 0, disablekb: 1, fs: 0, iv_load_policy: 3 }, // the picture alone, as far as YouTube lets a page choose
          events: {
            onReady: () => { made.getIframe().title = t("Live camera: {camera}", { camera: cam.name }); made.mute(); made.playVideo(); },
            onStateChange: ({ data }) => {
              if (data !== YT.PlayerState.PLAYING) return;
              clearTimeout(late);
              slider.disabled = false;
              if ($(".wide")) $(".wide").disabled = false;
              tell();
              made.moved?.();
              done(made === player);
            },
            onError: () => ended(t("This stream is not running. The resort may have started a new one: see its own page above.")),
          },
        });
      });
    } catch (error) {
      if (mine === run) poster(error.message);
      return false;
    }
  }
  async function live() {
    if (player) { run++; back = 0; mark("live"); tell(); player.seekTo(seconds(), true); player.playVideo(); } else if (await start()) { mark("live"); tell(); }
  }
  /** Shows the stream from `from` seconds ago to now, one picture every 5 minutes, as fast as YouTube brings them. */
  async function replay(from) {
    if (!await start()) return;
    const mine = ++run;
    mark("back");
    const end = seconds();
    if (!end) { out.textContent = t("This stream can’t go back"); mark("live"); return; }
    for (back = Math.min(from, Math.floor(end / STEP) * STEP); back > 0; back -= STEP) {
      tell();
      await jump(seconds() - back);
      if (mine !== run || !root.isConnected) return;
    }
    live();
  }
  if (cam) {
    poster();
    root.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.cam) {
        cam = resort.streams[button.dataset.cam];
        for (const b of root.querySelectorAll("[data-cam]")) b.setAttribute("aria-pressed", b === button);
        poster();
        if (online) live();
      } else if (button.dataset.go === "back") replay(BACK);
      else if (button.dataset.go === "live" || button.matches(".start")) live();
      else if (button.matches(".wide")) stage.requestFullscreen().catch(() => {});
    });
    // Dragging picks a time. The stream plays on from there.
    slider.addEventListener("input", () => {
      if (!player) return;
      run++;
      back = Math.min(-slider.value, Math.floor(seconds() / STEP) * STEP);
      if (!back) return live();
      mark("");
      tell();
      player.seekTo(seconds() - back, true);
      player.playVideo();
    });
  }

  /* ---- Satellite ---- */
  let looked = 0, looking = false, clearing = null;
  let shots = {}; // the newest picture and the last clear one, each as { canvas, taken, clouds }
  async function take(most, known) {
    const canvas = document.createElement("canvas"), fine = !navigator.connection?.saveData; // when read by the page itself, about 5 MB, or 1.4 MB with half the detail
    try {
      const made = (await madeFor(resort.linked ?? resort.id, resort.space))?.[most ? "clear" : "newest"];
      if (made) return made.taken === known ? { same: true } : { canvas, ...(await finished(canvas, made)) };
    } catch (error) { console.warn("Finished satellite picture:", error); } // then the page makes it
    const got = await newest(canvas, resort.space, fine, most, known);
    if (!got) throw new Error("the newest pictures miss the resort");
    return { canvas, ...got };
  }
  /** The last picture without many clouds. It is asked for once, also if a tap comes while it is on its way. */
  const clear = () => clearing ??= take(CLOUDY).then((shot) => { shots.clear = shot; }).catch((error) => { clearing = null; throw error; });
  /** Shows one of the pictures with its date and cloud cover, and offers the other one if the newest is covered. */
  function put(which) {
    const { canvas, taken: at, clouds } = shots[which], to = $(".shot canvas"), button = $(".clearer"), taken = new Date(at);
    to.width = canvas.width; to.height = canvas.height;
    to.getContext("2d").drawImage(canvas, 0, 0);
    const day = (date) => Date.parse(date.toLocaleDateString("en-CA")), days = Math.round((day(new Date()) - day(taken)) / 864e5);
    $(".taken p").innerHTML = `<b>${zoned(taken.getTime(), clock(taken, { weekday: "short", day: "numeric", month: "short" }))}</b> <span>${days < 1 ? t("today") : days === 1 ? t("yesterday") : t("{n} days ago", { n: days })}</span><small${clouds >= CLOUDY ? ' class="covered"' : ""}>${t("Cloud cover")} ${Math.round(clouds)}%</small>`;
    button.hidden = shots.newest.clouds < CLOUDY; // the newest is the last clear one
    button.disabled = false;
    button.dataset.to = which === "newest" ? "clear" : "newest";
    button.textContent = which === "newest" ? t("Last clear picture") : t("Newest picture");
  }
  async function other(button) {
    const { to } = button.dataset;
    button.disabled = true;
    button.textContent = t("Loading…");
    try {
      if (!shots[to]) await clear();
      put(to);
    } catch (error) {
      console.warn("Satellite picture:", error);
      button.disabled = false;
      button.textContent = t("Didn’t load, try again");
    }
  }
  root.addEventListener("click", ({ target }) => {
    if (target.closest(".again")) look();
    else if (target.closest(".clearer")) other(target.closest(".clearer"));
  });
  async function look() {
    if (!resort.space || looking || Date.now() - looked < 3 * 3600e3) return;
    looking = true;
    const empty = $(".shot .empty");
    if (!looked) empty.innerHTML = `${icon("satellite", "big")}<b>${t("Loading the picture…")}</b>`;
    try {
      const shot = await take(null, shots.newest?.taken);
      looked = Date.now();
      if (!shot.same) { // else it is on the page already
        shots = { newest: shot };
        clearing = null;
        empty.hidden = true;
        $(".pins").hidden = false;
        put("newest");
      }
      if (shots.newest.clouds >= CLOUDY) clear().catch((error) => console.warn("Satellite picture:", error)); // else the newest is the last clear one
    } catch (error) {
      if (!looked) empty.innerHTML = `${icon("satellite", "big")}<b>${t("The picture didn’t load")}</b><span>${error instanceof TypeError ? t("The picture store can’t be reached from here.") : ""}</span><button class="again">${t("Try again")}</button>`;
      console.warn("Satellite picture:", error);
    }
    looking = false;
  }

  return {
    /** Loads the satellite pictures before the tab is opened. */
    ahead: look,
    /** Puts the tab on the page and starts the camera. One that was running when the tab was left has lost its frame, so it starts anew. */
    show(place) {
      if (root.parentNode !== place || place.childNodes.length > 1) {
        if (player) poster();
        place.replaceChildren(root);
        if (cam && online) live();
      }
      look();
    },
  };
}
