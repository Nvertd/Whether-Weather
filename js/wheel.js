// The mouse wheel over a wide table: turning it slides the table sideways. Outside the table, and past its first or last column, it scrolls the page as always.
const PAUSE = 200; // ms without a turn, after which the next one is a new movement
const REST = 450; // ms for which a movement that has reached an end is held there, so that the page doesn't jump off with what is left of it
let last = -Infinity, owner = null; // when the wheel last turned, and the table that the movement belongs to, if any
let slide = null; // { el, x, to, at }: the table on its way

/* A movement belongs to where it began. So a page that is being scrolled goes on when a table comes under the mouse. */
document.addEventListener("wheel", (e) => {
  if (e.timeStamp - last > PAUSE) owner = { el: e.target.closest?.("[data-wheel]") ?? null, end: 0 };
  last = e.timeStamp;
}, { capture: true, passive: true });
document.addEventListener("pointerdown", () => { slide = null; }, { capture: true, passive: true });
document.addEventListener("keydown", () => { slide = null; }, { capture: true, passive: true });

function step(now) {
  if (!slide) return;
  const { el, to } = slide, dt = Math.min(64, now - slide.at);
  if (!el.isConnected || Math.abs(el.scrollLeft - slide.set) > 2) { slide = null; return; } // something else has moved it
  slide.at = now;
  slide.x += (to - slide.x) * (1 - Math.exp(-dt / 55));
  if (Math.abs(to - slide.x) < 0.5) slide.x = to;
  el.scrollLeft = slide.x;
  slide.set = el.scrollLeft;
  if (slide.x === to) slide = null; else requestAnimationFrame(step);
}

/** Lets the wheel slide `el`. `smooth` tells whether single turns may glide. */
export function wheelSideways(el, smooth) {
  el.dataset.wheel = "";
  el.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.shiftKey || e.metaKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return void (slide = null); // zooming, or sideways already
    if (owner?.el !== el) return;
    const by = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? el.clientWidth * 0.8 : 1); // Firefox may count in lines
    const most = el.scrollWidth - el.clientWidth, from = slide?.el === el ? slide.to : el.scrollLeft;
    if (by < 0 ? from <= 1 : from >= most - 1) {
      if (owner.moved && !owner.end) owner.end = e.timeStamp;
      if (owner.moved && e.timeStamp - owner.end < REST) e.preventDefault();
      return;
    }
    e.preventDefault();
    owner.moved = true; owner.end = 0;
    const to = Math.max(0, Math.min(most, from + by));
    if (!smooth() || Math.abs(by) < 40) { slide = null; el.scrollLeft = to; return; } // a trackpad glides by itself
    const running = slide?.el === el;
    slide = running ? { ...slide, to } : { el, x: el.scrollLeft, set: el.scrollLeft, to, at: performance.now() };
    if (!running) requestAnimationFrame(step);
  }, { passive: false });
}
