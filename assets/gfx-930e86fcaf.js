// Small graphics as SVG strings. Every one also has its value in words next to it.
import { t, both } from "./lang-c0a8f30c3c.js";
import { clock, hourName, rainAmount, rainNumber, snowAmount, snowNumber, unit, units } from "./units-f105caccd4.js";
import { amounts, mainType, parts } from "./model-453217b747.js";

const n1 = (v) => +v.toFixed(1);
const svg = (w, h, inside, cls = "") => `<svg class="gfx ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
/** An invisible area that shows a note on hover. */
const hit = (x, y, w, h, tip) => `<rect class="hit" x="${n1(x)}" y="${y}" width="${n1(w)}" height="${h}" data-tip="${tip}"/>`;

/** A ring filled to a percentage. It is as large as its box allows, with a margin around it. */
export function ring(percent) {
  const r = 34, all = 2 * Math.PI * r;
  return `<div class="ringbox">${svg(90, 90, `<circle cx="45" cy="45" r="${r}" class="track"/>
    <circle cx="45" cy="45" r="${r}" class="fill" stroke-dasharray="${n1((all * (percent ?? 0)) / 100)} ${n1(all)}" transform="rotate(-90 45 45)"/>
    <text x="45" y="52.500" class="num">${percent == null ? "–" : `${Math.round(percent)}%`}</text>`, "round")}</div>`;
}

/** The moon as it looks from the north at a phase from 0 (new) over 0.5 (full) to 1. */
export function moonFace(phase) {
  const r = 7, lit = phase < 0.5 ? phase : 1 - phase, edge = n1(r * Math.abs(Math.cos(2 * Math.PI * lit)));
  return `<svg class="face" viewBox="-9 -9 18 18" aria-hidden="true"><circle r="${r}"/><path d="M0-${r}A${r} ${r} 0 0 1 0 ${r}A${edge} ${r} 0 0 ${lit > 0.25 ? 1 : 0} 0-${r}z"${phase > 0.5 ? ' transform="scale(-1 1)"' : ""}/></svg>`;
}
/** The name of a phase. The four main ones hold for about a day around their moment. */
export function phaseName(phase) {
  const near = Math.round(phase * 4);
  if (Math.abs(phase * 4 - near) < 0.14) return [t("New moon"), t("First quarter"), t("Full moon"), t("Last quarter"), t("New moon")][near];
  return [t("Waxing crescent"), t("Waxing gibbous"), t("Waning gibbous"), t("Waning crescent")][Math.floor(phase * 4)];
}

/**
 * Sun and moon on one circle that stands for 24 hours. The horizon cuts it so that the arc above is the
 * day's share of daylight. `sun` and `moon` are { up, part }: over or under the horizon, and which part of
 * the time between rise and set (or set and rise) has passed. They rise on the left and set on the right.
 */
export function skyCircle(daylight, sun, moon, icons) {
  const cx = 75, cy = 62, r = 46, half = Math.PI * Math.min(0.999, Math.max(0.001, daylight));
  const spot = (angle) => [cx + r * Math.sin(angle), cy - r * Math.cos(angle)];
  const [x, y] = spot(half), big = daylight > 0.5 ? 1 : 0;
  const body = (b, cls, icon) => {
    if (!b) return "";
    const [bx, by] = spot(b.up ? half * (2 * b.part - 1) : half + 2 * (Math.PI - half) * b.part);
    return `<g class="${cls}${b.up ? "" : " under"}" transform="translate(${n1(bx)} ${n1(by)})"><circle r="12"/>${icon.replace("<svg", '<svg x="-9" y="-9" width="18" height="18"')}</g>`;
  };
  return svg(150, 124, `<path d="M${n1(2 * cx - x)} ${n1(y)}A${r} ${r} 0 ${big} 1 ${n1(x)} ${n1(y)}z" class="dayside"/>
    <path d="M${n1(2 * cx - x)} ${n1(y)}A${r} ${r} 0 ${big} 1 ${n1(x)} ${n1(y)}" class="dayarc"/>
    <path d="M${n1(x)} ${n1(y)}A${r} ${r} 0 ${1 - big} 1 ${n1(2 * cx - x)} ${n1(y)}" class="dash"/>
    <path d="M6 ${n1(y)}H144" class="axis"/>${body(moon, "moon", icons.moon)}${body(sun, "sun", icons.sun)}${moon?.tip ? `<circle cx="${cx}" cy="${cy}" r="62" class="hit" data-tip="${moon.tip}" data-moon="${moon.phase}"/>` : ""}`, "sky"); // a tap anywhere on it shows the moon
}

/** The next hours: a bar for what falls, colored by type, with the amount of its main type on top. Under it the chance, and under a line the hour. */
export function rainBars(hours, tail = () => "") {
  const all = hours.map(parts), total = (p) => p.snow + p.mix + p.rain, highest = Math.max(...all.map(total));
  const top = Math.max(2, highest), tall = highest < 0.5 ? 24 : 74; // what fills the height. Hardly anything needs little room
  const W = 320, left = 24, base = tall + 17, step = (W - left) / 12, H = base + 44;
  const bars = hours.map((h, i) => {
    const x = left + i * step, mid = n1(x + step / 2), most = mainType(h);
    let y = base;
    const shapes = !h.phase ? "" : ["rain", "mix", "snow"].filter((kind) => all[i][kind] >= 0.05).map((kind) => {
      const high = Math.max(3, (all[i][kind] / top) * tall);
      y -= high;
      return `<rect x="${n1(x + 4)}" y="${n1(y)}" width="${n1(step - 8)}" height="${n1(high - (y + high < base ? 1.5 : 0))}" rx="2" class="p-${kind}"/>`;
    }).join("");
    return `${shapes}${most ? `<text x="${mid}" y="${n1(y - 5)}" class="tiny n-${most.kind}">${typeNumber(most)}</text>` : ""}
      <text x="${mid}" y="${base + 17}" class="tiny n-${most?.kind ?? "none"}">${h.chance ?? "–"}</text><text x="${mid}" y="${H - 6}" class="tiny">${units.clock === "h12" && i % 2 ? "" : hourName(h.time)}</text>
      ${hit(x, 0, step, H, `${clock(h.time)}: ${t("{n}% chance", { n: h.chance ?? "–" })}${t(", ")}${fallWords(h)}${tail(h)}`)}`;
  }).join("");
  return svg(W, H, `<path d="M${left} ${base + 0.75}H${W}" class="axis"/><path d="M0 ${base + 24.5}H${W}" class="axis"/><text x="0" y="${base + 17}" class="tiny start">%</text>${bars}`);
}
/** The number on a bar, without its unit: that stands in the header, see `typeUnit`. */
export const typeNumber = ({ kind, amount }) => (kind === "snow" ? snowNumber : rainNumber)(amount);
export const typeUnit = (kind) => unit(kind === "snow" ? "snow" : "rain");
/** What falls, in words. */
export function fallWords(x) {
  const { snow, rain } = amounts(x), most = mainType(x);
  const all = both([snow != null && t("{amount} of new snow", { amount: snowAmount(snow) }), rain != null && t("{amount} of rain", { amount: rainAmount(rain) })]) || t("nothing expected");
  return most?.kind === "mix" ? t("{amount} of slush, from {all}", { amount: rainAmount(most.amount), all }) : all;
}
/** One bar divided by type. `of` is the amount that fills the whole width, and `gone` what of it has fallen already, which is paler. */
export function typeBar(p, of = p.snow + p.mix + p.rain, gone = { snow: 0, mix: 0, rain: 0 }) {
  const list = ["snow", "mix", "rain"], left = Object.fromEntries(list.map((kind) => [kind, p[kind] - gone[kind]]));
  const piece = (kind, v, cls = "") => (v >= 0.05 ? `<i class="p-${kind}${cls}" style="width:${n1((v / of) * 100)}%"></i>` : "");
  return `<span class="typebar" aria-hidden="true">${list.map((kind) => piece(kind, gone[kind], " gone")).join("")}${list.map((kind) => piece(kind, left[kind])).join("")}</span>`;
}

/** Snow depth over days, solid up to `now` and dashed after it, with a dot at `here`. Points are { v, tip, label }. `W` is about how wide the drawing shows, so that its words keep their size. */
export function depthChart(points, now, here = now, W = 520, H = 128) {
  const low = H - 24, left = 40, high = Math.max(10, ...points.map((p) => p.v ?? 0));
  const round = high > 100 ? 50 : high > 40 ? 20 : 10, top = Math.ceil(high / round) * round;
  const step = (W - left) / points.length, x = (i) => left + (i + 0.5) * step, y = (v) => low - (v / top) * (low - 12);
  const path = (list, first) => list.map((p, i) => `${i ? "L" : "M"}${n1(x(i + first))} ${n1(y(p.v ?? 0))}`).join("");
  const past = points.slice(0, now + 1), next = points.slice(now);
  return svg(W, H, `<path d="M${left} ${y(top)}H${W}M${left} ${y(top / 2)}H${W}" class="grid"/>
    <text x="${left - 6}" y="${y(top) + 4}" class="tiny end">${top} ${unit("snow")}</text><text x="${left - 6}" y="${y(top / 2) + 4}" class="tiny end">${top / 2}</text>
    <path d="${path(points, 0)}L${n1(x(points.length - 1))} ${low}L${n1(x(0))} ${low}z" class="area"/>
    <path d="M${left} ${low}H${W}" class="axis"/><path d="${path(past, 0)}" class="line"/><path d="${path(next, now)}" class="line later"/>
    <path d="M${n1(x(here))} 8V${low}" class="grid"/><circle cx="${n1(x(here))}" cy="${n1(y(points[here].v ?? 0))}" r="4.500" class="here"/>
    ${points.map((p, i) => `${p.label && (i === here || x(i) < W - 12) ? `<text x="${n1(x(i))}" y="${H - 6}" class="tiny">${p.label}</text>` : ""}${hit(x(i) - step / 2, 0, step, H, p.tip)}`).join("")}`);
}
