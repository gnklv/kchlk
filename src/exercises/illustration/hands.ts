import type { Point3 as P } from "../domain/geometry";
import { add, cross, unit, scale } from "./vectors";
import type { Solid, Ring } from "./surface";

export type Hold =
  "grip" | "underhand" | "rack" | "support" | "supine" | "overhead";

// The palm, index through little finger and opposing thumb are one skin surface.
// Finger lengths and taper follow the digit, independent of camera and side.
const digits = [
  { x: 7.4, length: 15, radius: 2.55 },
  { x: 2.35, length: 17, radius: 2.65 },
  { x: -2.65, length: 15.5, radius: 2.5 },
  { x: -7.1, length: 12, radius: 2.15 },
] as const;

export function handParts(
  grip: P,
  axis: P = [1, 0, 0],
  base: P,
  sign: number,
  size: number,
  hold: Hold,
): Solid[] {
  const group = "hand" + sign;
  const parts: Solid[] = [];
  const part = (rings: Ring[]) =>
    parts.push({
      group,
      rings,
      color: "var(--skin)",
      digit: parts.length || undefined,
    });
  const flat = hold === "support" || hold === "supine";
  const origin: P = flat
    ? [grip[0], (hold === "supine" ? -33 : 0) + 5 * size, grip[2]]
    : grip;
  const u: P = flat ? [1, 0, 0] : unit(axis);
  const normal = cross(u, add(base, scale(grip, -1)));
  const w: P = flat
    ? [0, 1, 0]
    : Math.hypot(...normal) < 1e-5
      ? unit(cross(u, Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]))
      : unit(normal);
  const v: P = flat ? [0, 0, 1] : cross(w, u);
  const vector = (x: number, y: number, z: number) =>
    scale(add(scale(u, x), add(scale(v, y), scale(w, z))), size);
  const point = (x: number, y: number, z: number) =>
    add(origin, vector(x, y, z));

  if (flat) {
    // A shallow arch leads from the heel of the palm into the knuckles.
    part(
      [
        [-10, 4, 3],
        [-5, 7, 4.8],
        [1, 9.4, 5],
        [7, 9.9, 3.7],
        [11, 8.1, 2.7],
      ].map(([y, r, d]) => [
        point(0, y!, d! - 5),
        vector(r!, 0, 0),
        vector(0, 0, d!),
      ]),
    );
    for (const { x, length, radius } of digits) {
      part(
        [0, 0.32, 0.65, 0.91, 1].map((t, i) => {
          const r = radius * [1.08, 0.97, 0.89, 0.74, 0.35][i]!;
          return [
            point(-sign * x * (0.94 + 0.31 * t), 8 + t * length, r - 5),
            vector(r, 0, 0),
            vector(0, 0, r),
          ];
        }),
      );
    }
    part(
      [
        [5, -4, 3.8],
        [8, 0, 3.5],
        [11, 4, 3],
        [14, 9, 2.4],
        [14.4, 11, 1.1],
      ].map(([x, y, r]) => [
        point(-sign * x!, y!, r! - 5),
        vector(r! * 0.85, sign * r! * 0.47, 0),
        vector(0, 0, r!),
      ]),
    );
  } else {
    // The shaft fixes the transverse axis. The wrist sets the bend plane.
    // On parallel overhead handles the thumb faces back towards the head.
    const thumb =
      hold === "overhead"
        ? -1
        : Math.abs(u[0]) < 0.7
          ? 1
          : hold === "underhand" || hold === "rack"
            ? sign
            : -sign;
    const dorsal = -thumb * sign;
    const rack = hold === "rack";
    const radius = 4.45 / size;
    part(
      [
        [13, 5, 4, 0],
        [10, 7.8, 6, 0],
        [7, 9.4, 7.9, 0.2],
        [5.5, 9.5, 7.8, 0],
        [3, 10, 4, 5],
        [0, 9, 2.7, 6.7],
      ].map(([y, r, d, z]) => [
        point(0, y!, z! * dorsal),
        vector(r!, 0, 0),
        vector(0, 0, d! * dorsal),
      ]),
    );
    for (const { x, length, radius: r } of digits) {
      const arc = (rack ? 1.95 : 4.19) + (length - 15) * 0.09;
      part(
        [-0.38, 0, arc * 0.25, arc * 0.48, arc * 0.7, arc * 0.9, arc].map(
          (a, k) => {
            const c = Math.cos(a) * dorsal,
              s = Math.sin(a);
            const thickness = r * [1.11, 1.06, 1, 0.99, 0.94, 0.83, 0.41][k]!;
            const distance = radius + r * (k === 6 ? 0.6 : 0.89);
            return [
              point(
                thumb * x * (1 - (0.045 * Math.max(0, a)) / arc),
                -distance * s,
                distance * c,
              ),
              vector(thickness, 0, 0),
              vector(0, -s * thickness, c * thickness),
            ];
          },
        ),
      );
    }
    // The thenar pad starts inside the palm. The tip rests across the index.
    part(
      [
        [5, 9, -0.5, 4.4],
        [7.6, 6.5, -3, 4.3],
        [8.3, 3.4, -6, 3.8],
        [7.6, 0, -8, 3.2],
        [4, -3, -8.7, 2.9],
        [1, -4, -8.6, 1.5],
      ].map(([x, y, z, r]) => [
        point(thumb * x!, y!, dorsal * z!),
        vector(r! * 0.85, -thumb * r! * 0.55, 0),
        vector(0, 0, r!),
      ]),
    );
  }
  return parts;
}
