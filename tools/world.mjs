// Makes js/world.js, the coarse world map of the resort page, from Natural Earth (public domain).
// In an empty folder: npm i world-atlas@2 topojson-client@3 topojson-simplify@3, copy this file there, then: node world.mjs > world.js
import { createRequire } from "node:module";
import { merge, mesh } from "topojson-client";
import { presimplify, simplify, sphericalTriangleArea, filter, filterWeight, sphericalRingArea } from "topojson-simplify";

const SIZE = 14400, TOP = 74, BOTTOM = -56; // units around the world, and the latitudes that are kept
let world = structuredClone(createRequire(import.meta.url)("world-atlas/countries-50m.json"));
world.objects.countries.geometries = world.objects.countries.geometries.filter((g) => g.id !== "010"); // no Antarctica
const small = 3e-6; // in steradians: finer bends and islands go
world = simplify(presimplify(world, sphericalTriangleArea), small);
world = filter(world, filterWeight(world, small * 1.5, sphericalRingArea));

const y = (lat) => Math.log(Math.tan(Math.PI / 4 + (Math.max(-80, Math.min(84, lat)) * Math.PI) / 360));
const spot = ([lon, lat]) => [Math.round(((lon + 180) / 360) * SIZE), Math.round(((y(TOP) - y(lat)) / (2 * Math.PI)) * SIZE)];
function path(lines, close) {
  let d = "";
  for (const line of lines) {
    let at = null, part = "";
    for (const p of line.map(spot)) {
      if (at && p[0] === at[0] && p[1] === at[1]) continue;
      part += at ? `${part.includes("l") ? (p[0] < at[0] ? "" : " ") : "l"}${p[0] - at[0]}${p[1] < at[1] ? "" : " "}${p[1] - at[1]}` : `M${p[0]} ${p[1]}`;
      at = p;
    }
    if (part.includes("l")) d += part + (close ? "z" : "");
  }
  return d;
}
// A coast that crosses the date line goes past the edge, and once more past the other edge.
const land = merge(world, world.objects.countries.geometries).coordinates.flat().flatMap((ring) => {
  let turn = 0, over = 0;
  const whole = ring.map(([lon, lat], i) => {
    if (i && Math.abs(lon - ring[i - 1][0]) > 180) turn += lon < ring[i - 1][0] ? 360 : -360;
    over ||= turn;
    return [lon + turn, lat];
  });
  return over ? [whole, whole.map(([lon, lat]) => [lon - over, lat])] : [whole];
});
const borders = mesh(world, world.objects.countries, (a, b) => a !== b).coordinates;
console.log(`// Made by tools/world.mjs from Natural Earth. A Mercator map, ${SIZE} units around, from ${TOP}° north to ${-BOTTOM}° south.
export const SIZE = ${SIZE}, TOP = ${TOP}, BOTTOM = ${BOTTOM};
export const LAND = "${path(land, true)}";
export const BORDERS = "${path(borders, false)}";`);
