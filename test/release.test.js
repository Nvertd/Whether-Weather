import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const file = (name) => fs.readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
test("the page only asks for files whose address changes with them", () => {
  const [{ files }] = JSON.parse(file("assets/releases.json")), page = file("index.html");
  const asked = [...page.matchAll(/(?:href|src)="(?!https:|data:)([^"]+)"/g)].map((m) => m[1]);
  for (const name of files.filter((f) => /\.(js|css)$/.test(f) && !f.startsWith("three-"))) {
    const body = file(`assets/${name}`);
    for (const m of body.matchAll(/(?:from |import\(|import )"\.\/([^"]+)"|"assets\/([^"]+)"|url\((?!"data:)([^)]+)\)/g)) asked.push(`assets/${m[1] ?? m[2] ?? m[3]}`);
    assert.doesNotMatch(body, /(from |import\(|import )"\.\.|"(models|resorts)\//);
  }
  for (const [, looks] of page.matchAll(/const LOOKS = (.*), PAGE_WORDS = /g)) for (const look of Object.values(JSON.parse(looks))) asked.push(...[look.dark, look.light, look.model, ...look.files].filter(Boolean)); // a resort may still be without them
  assert.ok(asked.length > 30);
  for (const path of asked) assert.ok(files.includes(path.replace("assets/", "")) && /-[0-9a-f]{10}\.\w+$/.test(path), path);
});
test("the script that saves files lists this release's files, and the page turns it on", () => {
  const [now, before] = JSON.parse(file("assets/releases.json")), sw = file("sw.js");
  assert.doesNotMatch(sw, /"%\w+%"/);
  const [files, later] = ["FILES", "LATER"].map((name) => JSON.parse(sw.match(new RegExp(`${name} = (\\[[^\\]]*\\])`))[1]));
  assert.deepEqual([...files, ...later].sort(), now.files);
  assert.ok(sw.includes(`OLDER = ${JSON.stringify(before.files)}`));
  assert.ok(later.length && later.every((name) => /^(resort|words|dark|light|model)-/.test(name)) && !files.some((name) => /^(resort|dark|light)-/.test(name))); // only what belongs to one resort waits, and all of it
  assert.match(file("index.html"), /<meta name="saving" content="on">/);
  assert.match(file("page.html"), /<meta name="saving" content="">/); // a file on the device and the page to work on save nothing
});
