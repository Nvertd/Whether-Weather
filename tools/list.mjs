// Writes js/list.js, the short list of all resorts:  node tools/list.mjs
// After a resort is added or its name, place or area changes. tools/release.mjs does it too.
import { writeFileSync } from "node:fs";

const path = new URL("../js/list.js", import.meta.url);
// js/resorts.js reads the list, so there has to be one before the first resort is known.
const { listFile } = await import("./resorts.mjs");
export const writeList = () => writeFileSync(path, listFile());
writeList();
