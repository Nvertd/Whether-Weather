// Makes the page that people open, index.html, from page.html:  node tools/release.mjs 30
// With "off" after the number, browsers stop saving the files and throw away what they have saved (see tools/sw.js).
// Browsers keep files for a while, and a page made of an old script and a new one breaks. So every file goes to assets/
// under a name with a fingerprint of what is in it: a file that changes gets a new address, and versions can't mix.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { basename, extname, join, posix } from "node:path";
import { RESORTS } from "./resorts.mjs";
import "./list.mjs"; // js/list.js is up to date from here on
import { fill } from "./looks.mjs";

const KEEP = 4; // releases whose files stay, for pages that are still open or saved
const [, , version, saving = "on"] = process.argv;
if (!version) throw new Error("Which version? node tools/release.mjs 30");
if (saving !== "on" && saving !== "off") throw new Error("After the version only \"on\" or \"off\"");
const root = new URL("..", import.meta.url).pathname, out = join(root, "assets");
mkdirSync(out, { recursive: true });

const made = new Map(); // path from the root, and its new name
/** Puts a file and all that it asks for in assets/, and gives its new name. The files must not ask for each other in a circle. */
function add(path) {
  if (made.has(path)) return made.get(path);
  let body = readFileSync(join(root, path));
  const kind = extname(path), here = posix.dirname(path);
  if (kind === ".js" && path !== "vendor/three.js") {
    body = String(body).replace(/(from |import\(|import )"(\.[^"]+)"/g, (_, word, to) => `${word}"./${add(posix.join(here, to))}"`)
      .replace(/"((?:models|resorts)\/[^"]+)"/g, (_, to) => `"assets/${add(to)}"`); // the page asks for these, so they start from its place
  } else if (kind === ".css") body = String(body).replace(/url\((?!"data:)([^)]+)\)/g, (_, to) => `url(${add(posix.join(here, to))})`);
  const name = `${basename(path, kind)}-${createHash("sha256").update(body).digest("hex").slice(0, 10)}${kind}`;
  writeFileSync(join(out, name), body);
  made.set(path, name);
  return name;
}
const asset = (path) => path && `assets/${add(path)}`;
/** What the first picture of the page needs of each resort. */
const looks = Object.fromEntries(RESORTS.map(({ id, linked, pictures, model }) => [id, { dark: asset(pictures?.dark), light: asset(pictures?.light), model: asset(model), files: [id, linked].filter(Boolean).flatMap((of) => ["resort.js", "words.js"].map((name) => `resorts/${of}/${name}`)).filter((path) => existsSync(join(root, path))).map(asset) }]));
const page = fill(readFileSync(join(root, "page.html"), "utf8"), looks)
  .replace(/(href|src)="((?:js|vendor)\/[^"]+|style\.css)"/g, (_, word, path) => `${word}="assets/${add(path)}"`)
  .replace('<meta name="version" content="">', `<meta name="version" content="${version}">`)
  .replace('<meta name="saving" content="">', `<meta name="saving" content="${saving}">`);
writeFileSync(join(root, "index.html"), page.replace("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- Made by tools/release.mjs from page.html -->"));

const list = join(out, "releases.json"), before = existsSync(list) ? JSON.parse(readFileSync(list)) : [];
const releases = [{ version, files: [...made.values()].sort() }, ...before.filter((r) => r.version !== version)].slice(0, KEEP);
writeFileSync(list, JSON.stringify(releases, null, 1));
// The files of a resort are only saved once someone opens it.
const later = [...made].filter(([path]) => path.startsWith("resorts/")).map(([, name]) => name);
writeFileSync(join(root, "sw.js"), readFileSync(join(root, "tools/sw.js"), "utf8")
  .replace("// Saves this page's own files", `// Version ${version}, made by tools/release.mjs from tools/sw.js.\n// Saves this page's own files`)
  .replace('"%ON%"', saving === "on").replace('"%FILES%"', JSON.stringify(releases[0].files.filter((name) => !later.includes(name)))).replace('"%LATER%"', JSON.stringify(later)).replace('"%OLDER%"', JSON.stringify(releases[1]?.files ?? [])));
const used = new Set(["releases.json", ...releases.flatMap((r) => r.files)]);
for (const name of readdirSync(out)) if (!used.has(name)) rmSync(join(out, name));
console.log(`Version ${version}: ${made.size} files`);
