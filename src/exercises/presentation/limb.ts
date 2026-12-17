import type { Point } from "./figure";

function disk({ x, y }: Point, r: number) {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

// The two common external tangents meet the joint caps without corners.
export function limbOutline(
  a: Point,
  b: Point,
  r: number,
  s: number,
  profile?: readonly [number, number, number, number],
) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length <= Math.abs(r - s)) return r >= s ? disk(a, r) : disk(b, s);
  const u = dx / length,
    v = dy / length;
  const along = (r - s) / length;
  const across = Math.sqrt(1 - along * along);
  function contact(center: Point, radius: number, sign: number) {
    return [
      center.x + radius * (along * u - sign * across * v),
      center.y + radius * (along * v + sign * across * u),
    ];
  }
  // Move each side independently along its normal. Reduce relief as
  // projected length vanishes, keeping a round cap for end-on views.
  function edge(sign: number) {
    const start = contact(a, r, sign),
      end = contact(b, s, sign);
    if (!profile) return "L" + (sign === 1 ? end : start);
    const strength = detailVisibility(length, Math.max(r, s));
    function control(t: number, amount: number) {
      return [
        start[0]! + (end[0]! - start[0]!) * t - sign * v * strength * amount,
        start[1]! + (end[1]! - start[1]!) * t + sign * u * strength * amount,
      ];
    }
    return sign === 1
      ? `C${control(0.3, profile[0])} ${control(0.65, profile[1])} ${end}`
      : `C${control(0.65, profile[3])} ${control(0.3, profile[2])} ${start}`;
  }
  return `M${contact(a, r, 1)} ${edge(1)} A${s} ${s} 0 ${s > r ? 1 : 0} 0 ${contact(b, s, -1)} ${edge(-1)} A${r} ${r} 0 ${r > s ? 1 : 0} 0 ${contact(a, r, 1)}Z`;
}

export function detailVisibility(length: number, jointRadius: number) {
  const t = Math.min(1, Math.max(0, (length / jointRadius - 1) / 1.6));
  return t * t * (3 - 2 * t);
}

// Round the hollow between two segments. At acute angles the tangent
// intersection can lie beyond a wrist or hip, so limit it to local tissue.
export function innerBend(a: Point, pivot: Point, b: Point, radius: number) {
  const la = Math.hypot(a.x - pivot.x, a.y - pivot.y);
  const lb = Math.hypot(b.x - pivot.x, b.y - pivot.y);
  const limit = Math.min(la, lb) * 0.7;
  if (limit <= radius) return "";
  const u = { x: (a.x - pivot.x) / la, y: (a.y - pivot.y) / la };
  const v = { x: (b.x - pivot.x) / lb, y: (b.y - pivot.y) / lb };
  const cross = u.x * v.y - u.y * v.x;
  if (Math.abs(cross) < 1e-6) return "";
  const r = radius * Math.sign(cross);
  const offset = (radius * (1 + u.x * v.x + u.y * v.y)) / Math.abs(cross);
  if (offset >= limit) return "";
  const reach = Math.min(limit, offset + radius * 1.6);
  const x = pivot.x - r * u.y,
    y = pivot.y + r * u.x;
  return `M${pivot.x} ${pivot.y} L${x + 0.25 * r * u.y + reach * u.x} ${y - 0.25 * r * u.x + reach * u.y} Q${x + offset * u.x} ${y + offset * u.y} ${pivot.x + 0.75 * r * v.y + reach * v.x} ${pivot.y - 0.75 * r * v.x + reach * v.y}Z`;
}
