// Small graphics as SVG strings. Every one also has its value in words next to it.
import { clock, hourName, unit } from "./units.js";

const n1 = (v) => +v.toFixed(1);
const svg = (w, h, inside, cls = "") => `<svg class="gfx ${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${inside}</svg>`;
/** An invisible area that shows a note on hover. */
const hit = (x, y, w, h, tip) => `<rect class="hit" x="${n1(x)}" y="${y}" width="${n1(w)}" height="${h}" data-tip="${tip}"/>`;

export function ring(percent) {
  const r = 34, all = 2 * Math.PI * r;
  return svg(90, 90, `<circle cx="45" cy="45" r="${r}" class="track"/>
    <circle cx="45" cy="45" r="${r}" class="fill" stroke-dasharray="${n1((all * (percent ?? 0)) / 100)} ${n1(all)}" transform="rotate(-90 45 45)"/>
    <text x="45" y="52" class="num">${percent == null ? "–" : `${Math.round(percent)}%`}</text>`, "round");
}

/** The sun's way over the day. `at`, `rise` and `set` are minutes after midnight. */
export function sunArc(at, rise, set) {
  const f = (at - rise) / (set - rise), up = f >= 0 && f <= 1;
  const x = up ? 65 - 48 * Math.cos(Math.PI * f) : f < 0 ? 8 : 122, y = up ? 58 - 44 * Math.sin(Math.PI * f) : 66;
  return svg(130, 76, `<path d="M17 58a48 44 0 0 1 96 0" class="dash"/><path d="M2 58h126" class="axis"/>
    <circle cx="${n1(x)}" cy="${n1(y)}" r="7" class="${up ? "sunup" : "sundown"}"/>`);
}

/** Chance of rain or snow for the next hours, colored by what would fall. */
export function chanceBars(hours) {
  const W = 320, H = 96, step = W / hours.length;
  const bars = hours.map((h, i) => {
    const tall = ((h.chance ?? 0) / 100) * 70;
    const text = `${clock(h.time)}: ${h.chance ?? "–"}% chance, ${h.kind === "mix" ? "slush" : h.kind} if anything falls`;
    return `${tall > 0 ? `<rect x="${n1(i * step + 3)}" y="${n1(76 - tall)}" width="${n1(step - 6)}" height="${n1(tall)}" rx="3" class="p-${h.kind}"/>` : ""}
      ${i % 3 ? "" : `<text x="${n1((i + 0.5) * step)}" y="93" class="tiny">${hourName(h.time)}</text>`}${hit(i * step, 0, step, H, text)}`;
  }).join("");
  return svg(W, H, `<path d="M0 6h${W}M0 41h${W}" class="grid"/><path d="M0 77h${W}" class="axis"/>${bars}`);
}

/** A line over time with a dot at `now`. Points are { v, tip }. */
export function trend(points, now) {
  const W = 320, H = 64, values = points.map((p) => p.v).filter((v) => v != null);
  if (values.length < 2) return "";
  const mid = (Math.min(...values) + Math.max(...values)) / 2, half = Math.max(4, (Math.max(...values) - Math.min(...values)) / 2);
  const step = W / points.length, x = (i) => (i + 0.5) * step, y = (v) => 32 - ((v - mid) / half) * 24;
  const line = points.map((p, i) => (p.v == null ? "" : `${i ? "L" : "M"}${n1(x(i))} ${n1(y(p.v))}`)).join("");
  return svg(W, H, `<path d="M${n1(x(now))} 0V${H}" class="grid"/><path d="${line}" class="line"/><circle cx="${n1(x(now))}" cy="${n1(y(points[now].v))}" r="4.500" class="here"/>
    ${points.map((p, i) => hit(i * step, 0, step, H, p.tip)).join("")}`);
}

/** Snow depth over days, solid up to `now` and dashed after it. Points are { v, tip, label }. */
export function depthChart(points, now) {
  const W = 520, H = 128, left = 40, high = Math.max(10, ...points.map((p) => p.v ?? 0));
  const round = high > 100 ? 50 : high > 40 ? 20 : 10, top = Math.ceil(high / round) * round;
  const step = (W - left) / points.length, x = (i) => left + (i + 0.5) * step, y = (v) => 104 - (v / top) * 92;
  const path = (list, first) => list.map((p, i) => `${i ? "L" : "M"}${n1(x(i + first))} ${n1(y(p.v ?? 0))}`).join("");
  const past = points.slice(0, now + 1), next = points.slice(now);
  return svg(W, H, `<path d="M${left} ${y(top)}H${W}M${left} ${y(top / 2)}H${W}" class="grid"/>
    <text x="${left - 6}" y="${y(top) + 4}" class="tiny end">${top} ${unit("snow")}</text><text x="${left - 6}" y="${y(top / 2) + 4}" class="tiny end">${top / 2}</text>
    <path d="${path(points, 0)}L${n1(x(points.length - 1))} 104L${n1(x(0))} 104z" class="area"/>
    <path d="M${left} 104H${W}" class="axis"/><path d="${path(past, 0)}" class="line"/><path d="${path(next, now)}" class="line later"/>
    <path d="M${n1(x(now))} 8V104" class="grid"/><circle cx="${n1(x(now))}" cy="${n1(y(points[now].v ?? 0))}" r="4.500" class="here"/>
    ${points.map((p, i) => `${p.label ? `<text x="${n1(x(i))}" y="122" class="tiny">${p.label}</text>` : ""}${hit(x(i) - step / 2, 0, step, H, p.tip)}`).join("")}`);
}
