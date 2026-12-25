// Taps on buttons, made dependable on iPhones. Safari turns a tap into hover first and drops the click when something on
// the page changes in that moment, as it does during and shortly after scrolling. The button then only looks chosen.
// So a finger's tap makes its own click here as soon as the finger is lifted, and the browser's own is left out.
const FAR = 8, LONG = 700, CALM = 150; // px a finger may move, ms it may rest, ms since the page last scrolled
const ALWAYS = ".top, .tabs, .backbar, dialog"; // buttons that also work while the page is still rolling. Elsewhere a tap only stops it

// The outline of the chosen control is for the keyboard. Browsers also draw it when a script moves the choice after a tap.
const { classList } = document.documentElement;
for (const type of ["pointerdown", "touchstart"]) addEventListener(type, () => classList.add("byhand"), { capture: true, passive: true });
addEventListener("keydown", () => classList.remove("byhand"), { capture: true });

let down = null, scrolled = -1e9, made = null;
const now = () => performance.now();
addEventListener("scroll", () => { scrolled = now(); }, { capture: true, passive: true });
document.addEventListener("touchstart", (e) => {
  const button = e.target.closest?.("button"), { clientX: x, clientY: y } = e.changedTouches[0];
  down = button && !button.disabled && e.touches.length === 1 && (button.closest(ALWAYS) || now() - scrolled > CALM) ? { button, target: e.target, x, y, at: now() } : null;
}, { capture: true, passive: true });
document.addEventListener("touchmove", (e) => {
  const { clientX, clientY } = e.changedTouches[0];
  if (down && Math.hypot(clientX - down.x, clientY - down.y) >= FAR) down = null;
}, { capture: true, passive: true });
document.addEventListener("touchcancel", () => { down = null; }, { capture: true, passive: true });
document.addEventListener("touchend", (e) => {
  const tap = down, { clientX, clientY } = e.changedTouches[0];
  down = null;
  if (!tap || !tap.target.isConnected || now() - tap.at > LONG || Math.hypot(clientX - tap.x, clientY - tap.y) >= FAR) return;
  if (e.cancelable) e.preventDefault(); // no hover and no click of the browser's own
  made = { at: now(), x: clientX, y: clientY };
  tap.target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX, clientY }));
}, { passive: false });
// If the browser's own click comes all the same, it must not count twice, nor press what has just opened under the finger.
document.addEventListener("click", (e) => {
  if (!e.isTrusted || !made || now() - made.at > LONG || Math.hypot(e.clientX - made.x, e.clientY - made.y) >= FAR) return;
  made = null;
  e.stopImmediatePropagation();
  e.preventDefault();
}, { capture: true });
