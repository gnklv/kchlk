import type { Solid } from "./surface";
import type { Point3 } from "../domain/geometry";
export function axle(
  center: Point3,
  width: number,
  radius: number,
  color: string,
): Solid {
  const [x, y, z] = center;
  return {
    color,
    rings: [-1, 1].map((sign) => [
      [x + (sign * width) / 2, y, z],
      [0, radius, 0],
      [0, 0, radius],
    ]),
  };
}

export function rail(x: number, a: Point3, b: Point3, r: number): Solid {
  const dy = b[1] - a[1],
    dz = b[2] - a[2],
    scale = r / Math.hypot(dy, dz);
  return {
    color: "var(--steel)",
    rings: [a, b].map((p) => [
      [x, p[1], p[2]],
      [r, 0, 0],
      [0, dz * scale, -dy * scale],
    ]),
  };
}
