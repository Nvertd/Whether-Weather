import test from "node:test";
import assert from "node:assert/strict";
import { loadAhead } from "../js/ahead.js";

globalThis.document = { documentElement: { dataset: { theme: "dark" } } };
const wait = (ms) => new Promise((go) => setTimeout(go, ms));

test("nothing loads before the typing pauses or while many resorts are left, and new picks stop the old ones", async () => {
  const { fetch } = globalThis, asked = [], stopped = [];
  globalThis.fetch = (url, { signal } = {}) => new Promise((_, no) => { asked.push(String(url)); signal.addEventListener("abort", () => { stopped.push(String(url)); no(signal.reason); }); });
  const warn = console.warn; console.warn = () => {};
  try {
    loadAhead(["giant", "maruike", "terakoya", "hasuike"]);
    await wait(600);
    assert.equal(asked.length, 0);
    loadAhead(["giant"]); await wait(200); loadAhead(["tsugaike"]);
    await wait(700);
    assert.ok(asked.some((url) => url.includes("tsugaike/dark.webp")) && !asked.some((url) => url.includes("giant")));
    const first = asked.length;
    loadAhead(["hakuba-iwatake"]);
    await wait(700);
    assert.equal(stopped.length, first);
    assert.ok(asked.slice(first).some((url) => url.includes("hakuba-iwatake/dark.webp")));
    loadAhead([]);
    await wait(50);
    assert.equal(stopped.length, asked.length);
  } finally { loadAhead([]); globalThis.fetch = fetch; console.warn = warn; }
});
