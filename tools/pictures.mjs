// Makes small finished files of the satellite pictures, so that the page needs no raw data:  node tools/pictures.mjs FOLDER
// FOLDER holds what the last run made. For each resort, or the mountain that linked ones share: <id>.json, the newest picture and the last clear one. Pictures that are there already are kept.
// Needs `sharp` to write the files. .github/workflows/pictures.yml runs this and puts the folder on the branch `pictures`.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { complete, RESORTS, SHARED } from "./resorts.mjs";
import { CLOUDY, keyOf, read } from "../js/satellite.js";

const folder = process.argv[2];
if (!folder) throw new Error("Which folder? node tools/pictures.mjs pictures");
mkdirSync(folder, { recursive: true });

/** Smooth steps between dots (Catmull-Rom), much like a browser draws a picture larger. */
const weights = (t) => [-0.5 * t + t * t - 0.5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, 0.5 * t + 2 * t * t - 1.5 * t ** 3, -0.5 * t * t + 0.5 * t ** 3];
/** The image turned into the frame, as W × H dots of red, green and blue. */
function turned({ image: { data, width, height }, W, H, matrix: [a, b, c, d, e, f] }) {
  const out = Buffer.alloc(W * H * 3), area = a * d - b * c, inside = (v, most) => Math.min(most, Math.max(0, v));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = x + 0.5 - e, q = y + 0.5 - f, u = (d * p - c * q) / area - 0.5, v = (a * q - b * p) / area - 0.5, i = Math.floor(u), j = Math.floor(v), across = weights(u - i), down = weights(v - j);
    for (let color = 0; color < 3; color++) {
      let sum = 0;
      for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) sum += down[m] * across[n] * data[(inside(j + m - 1, height - 1) * width + inside(i + n - 1, width - 1)) * 4 + color];
      out[(y * W + x) * 3 + color] = inside(Math.round(sum), 255);
    }
  }
  return out;
}

for (const { id, space } of [...SHARED, ...RESORTS.filter((r) => !r.linked)].map((r) => complete(r))) if (space) {
  const about = join(folder, `${id}.json`), key = keyOf(space), old = existsSync(about) ? JSON.parse(readFileSync(about, "utf8")) : {}, last = old.key === key ? old : {};
  const make = async (known, most) => { // the picture that is there already, or a new one
    const got = await read(space, true, most, known?.taken);
    if (got?.same) return known;
    if (!got) { if (known) return known; throw new Error(`${id}: the newest pictures miss the resort`); }
    const file = `${id}-${got.taken.replace(/\D/g, "").slice(0, 14)}.webp`;
    const made = await sharp(turned(got), { raw: { width: got.W, height: got.H, channels: 3 } }).webp({ quality: 90, effort: 6 }).toFile(join(folder, file));
    console.log(`${file}: ${got.W} × ${got.H}, ${Math.round(made.size / 1024)} KB, cloud cover ${got.clouds}%`);
    return { file, taken: got.taken, clouds: got.clouds };
  };
  const newest = await make(last.newest), clear = newest.clouds < CLOUDY ? newest : await make(last.clear, CLOUDY);
  writeFileSync(about, JSON.stringify({ key, checked: new Date().toISOString(), newest, clear }));
  for (const name of readdirSync(folder)) if (name.startsWith(`${id}-`) && name !== newest.file && name !== clear.file) rmSync(join(folder, name));
}
