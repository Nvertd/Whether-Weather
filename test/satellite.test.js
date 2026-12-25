import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { utm, levels, unstep, tone, frameOf, cornerOf } from "../js/satellite.js";
import { spaceOf } from "../tools/space.mjs";
import { RESORTS } from "../tools/resorts.mjs";

test("places in a UTM zone", () => {
  assert.deepEqual(utm(0, 141, 54).map(Math.round), [500000, 0]);
  const [e, n] = utm(36.7025, 137.817, 54);
  assert.ok(Math.abs(e - 215647) < 2 && Math.abs(n - 4066594) < 2, `${e} ${n}`);
});

test("the corner of a map square", () => {
  assert.deepEqual(cornerOf("54STF", 36.7), [199980, 4100040]); // from the files themselves
  assert.deepEqual(cornerOf("54TWN", 42.8), [499980, 4800000]);
});

test("reads the parts of a picture file", () => {
  const v = new DataView(new ArrayBuffer(200)), tags = [[256, 3, 1, 1024], [258, 3, 1, 16], [259, 3, 1, 8], [317, 3, 1, 2], [322, 3, 1, 512], [324, 4, 4, 120], [325, 4, 4, 140]];
  v.setUint32(0, 0x2a4949, true); v.setUint32(4, 8, true); v.setUint16(8, tags.length, true);
  tags.forEach(([tag, type, count, value], i) => { const p = 10 + i * 12; v.setUint16(p, tag, true); v.setUint16(p + 2, type, true); v.setUint32(p + 4, count, true); v.setUint32(p + 8, value, true); });
  [1000, 2000, 3000, 4000, 11, 22, 33, 44].forEach((x, i) => v.setUint32(120 + i * 4 + (i > 3 ? 4 : 0), x, true));
  const [one, ...rest] = levels(v.buffer);
  assert.equal(rest.length, 0);
  assert.deepEqual([one.width, one.side, one.place(2), one.length(3)], [1024, 512, 3000, 44]);
  assert.throws(() => levels(new ArrayBuffer(200)));
});

test("steps become values again, row by row", () => {
  assert.deepEqual([...unstep(new Uint16Array([5, 1, 65535, 7, 0, 2]), 3)], [5, 6, 5, 7, 7, 9]);
});

test("snow in the sun stays below plain white", () => {
  assert.equal(tone(0), 0);
  assert.ok(tone(10000) < 235 && tone(3000) > 60);
  assert.equal(tone(20000), 255);
});

test("the picture is turned like the trail map, with the resort in the middle and 12% around it", () => {
  for (const { space, bands, model, linked, name } of RESORTS) if (space) {
    const frame = frameOf(space), [base, , top] = bands.map((b) => frame.at(b.at));
    if (!linked) assert.ok(top[1] < base[1] - 0.2, `${name}: the mountain is not up`); // a shared picture is turned for the whole mountain, not for each of its resorts
    for (const k of [0, 1]) {
      const v = frame.edge.map((p) => p[k]);
      assert.ok(Math.abs(Math.min(...v) - 0.12 / 1.24) < 1e-6 && Math.abs(Math.max(...v) - 1.12 / 1.24) < 1e-6);
    }
    const back = frame.at(frame.ground([0.3, 0.8]));
    assert.ok(Math.hypot(back[0] - 0.3, back[1] - 0.8) < 1e-9);
    const { view, ...given } = space;
    assert.deepEqual(given, spaceOf(JSON.parse(fs.readFileSync(new URL(`../${model}`, import.meta.url))), space.square));
  }
});
