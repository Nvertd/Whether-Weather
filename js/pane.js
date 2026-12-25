// Keeps Safari's address bar small on iPhones, the way the games do it (their addressbar.js).
// Only a finger that scrolls the document shrinks the bar, and one that scrolls it back brings the bar out again. So the
// document is made taller than the screen and the page is pinned on top of it, in a pane that scrolls by itself. Once the
// bar is small, swipes only move the pane, and the document stays where it is.
// A game's table fits the screen. This page is long, so there are two differences: while the bar still shows, the pane
// moves along with the document, so that the swipe that shrinks the bar is an ordinary scroll of the page. And in a
// browser whose bar doesn't shrink, the page goes back to scrolling as usual after the first swipe.
const agent = navigator.userAgent, html = document.documentElement;
const iPhone = /iPhone|iPod/.test(agent) && navigator.standalone !== true; // opened from the Home Screen there is no bar
const upright = matchMedia("(max-width: 860px) and (orientation: portrait)");
const REST = 600, STEP = 75, STILL = 250; // px where the document rests, px between its stops, ms without movement
const ENOUGH = 160; // px of scrolling after which every bar that can shrink has done so

let on = false, wanted = iPhone, down = false, from = null, block = null, timer, low = innerHeight, wide = innerWidth;
let along = true, last = 0, pushed = 0; // whether the pane moves with the document, where that was, and how far it went up while the bar showed
let small, large;

const inPane = () => document.querySelector("#page:not([hidden])") ?? document.getElementById("search");
/** What scrolls the page: the pane on an iPhone, and else the document. */
export const pane = () => (on ? inPane() : document.scrollingElement);

const typing = () => document.activeElement?.matches("input:not([type=range]), textarea") ?? false;
const probe = (unit) => {
  const d = document.createElement("div");
  d.style.cssText = `position:fixed;top:0;width:0;visibility:hidden;pointer-events:none;height:100${unit}`;
  document.body.append(d);
  return d;
};
/** Some browsers report the same height with and without the bar. There the smallest one seen stands for "showing". */
const shrunk = () => innerHeight - (large.offsetHeight - small.offsetHeight > 20 ? small.offsetHeight : low) > 25;
function measure() {
  if (innerWidth !== wide) { wide = innerWidth; low = innerHeight; } // the phone was turned
  else if (!typing()) low = Math.min(low, innerHeight);
  html.classList.toggle("barup", on && !shrunk());
}
function update() {
  const now = wanted && upright.matches;
  if (now === on) return;
  const y = pane().scrollTop;
  on = now;
  history.scrollRestoration = on ? "manual" : "auto";
  html.classList.toggle("barroom", on);
  measure();
  along = !shrunk();
  pushed = 0;
  if (on) rest();
  pane().scrollTop = y;
}
function rest() {
  last = REST;
  scrollTo(0, REST);
}
function settle() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!on || down || typing()) return;
    if (along && !shrunk() && pushed > ENOUGH) { wanted = false; update(); return; } // this bar doesn't shrink
    if (!along && scrollY < REST / 2) pane().scrollTo({ top: 0, behavior: "smooth" }); // a tap on the clock at the top of the screen
    if (Math.abs(scrollY - REST) > 1) rest();
    along = !shrunk();
    pushed = 0;
  }, STILL);
}
/** Something under the finger that can still scroll the way it moves. */
function scrolls(node, dy) {
  for (let e = node; e && e !== document.body && e !== html; e = e.parentElement) {
    const room = e.scrollHeight - e.clientHeight;
    if (room > 1 && /auto|scroll/.test(getComputedStyle(e).overflowY) && (dy > 0 ? e.scrollTop > 0 : e.scrollTop < room - 1)) return true;
  }
  return false;
}
/** Sliders, and things wider than their box, need sideways swipes. */
function slides(node) {
  for (let e = node; e && e !== document.body && e !== html; e = e.parentElement) {
    if (e.matches("input") || (e.scrollWidth - e.clientWidth > 1 && /auto|scroll/.test(getComputedStyle(e).overflowX))) return true;
  }
  return false;
}

if (iPhone) {
  small = probe("svh");
  large = probe("lvh");
  // Places to stop, close together, so that the document never glides far.
  for (let y = 0; y <= REST * 2.5; y += STEP) document.body.append(Object.assign(document.createElement("i"), { className: "barstop", style: `top:${y}px` }));
  upright.addEventListener("change", update);
  addEventListener("resize", () => { if (on) measure(); });
  addEventListener("focusout", settle);
  addEventListener("scroll", () => {
    if (!on) return;
    const by = scrollY - last;
    last = scrollY;
    if (along && by) { inPane().scrollTop += by; if (!shrunk()) pushed += by; }
    settle();
  }, { passive: true });
  // The element under the finger is listened to as well: if a redraw takes it off the page, nothing else hears the rest of the touch.
  let touched = null;
  const release = () => {
    touched?.removeEventListener("touchmove", move);
    for (const type of ["touchend", "touchcancel"]) touched?.removeEventListener(type, lift);
    touched = null;
  };
  const lift = (e) => {
    down = e.touches.length > 0;
    if (!down) release();
    settle();
  };
  const move = (e) => {
    if (!on || !e.cancelable) return;
    if (e.touches.length > 1) { if (shrunk()) e.preventDefault(); return; }
    if (!from) return;
    const dx = e.touches[0].clientX - from.clientX, dy = e.touches[0].clientY - from.clientY;
    // Decided once, at the first movement, because one that starts sideways can still turn up or down.
    if (block === null && (dx || dy)) {
      const back = dy > 0 && along && inPane().scrollTop > 0; // the pane goes down with the document
      block = (dy > 0 || shrunk()) && !back && !(Math.abs(dy) >= Math.abs(dx) ? scrolls(e.target, dy) : slides(e.target));
    }
    if (block) e.preventDefault();
  };
  addEventListener("touchstart", (e) => {
    down = true;
    block = null;
    from = e.touches.length === 1 ? e.touches[0] : null;
    along = !shrunk() && !document.querySelector("dialog[open]");
    if (e.target === touched) return;
    release();
    touched = e.target;
    touched.addEventListener("touchmove", move, { passive: false });
    for (const type of ["touchend", "touchcancel"]) touched.addEventListener(type, lift, { passive: true });
  }, { passive: true });
  for (const type of ["touchend", "touchcancel"]) addEventListener(type, lift, { passive: true });
  addEventListener("touchmove", move, { passive: false });
  update();
}
